import { useListAppointments, useUpdateAppointment, getListAppointmentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getStatusBadgeColor, getStatusLabel, formatTime } from "@/lib/formatters";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, Clock, UserCheck, XCircle, Ban, RefreshCw, CalendarDays, AlertCircle, ArrowRightLeft } from "lucide-react";
import { Link } from "wouter";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type AppointmentStatus = "scheduled" | "waiting" | "in_examination" | "completed" | "cancelled" | "no_show";

const statusOrder: Record<AppointmentStatus, number> = {
  in_examination: 0,
  waiting: 1,
  scheduled: 2,
  completed: 3,
  cancelled: 4,
  no_show: 5,
};

export default function Secretary() {
  const queryClient = useQueryClient();
  const todayStr = new Date().toISOString().slice(0, 10);
  const [arrivingId, setArrivingId] = useState<number | null>(null);

  const { data: appointments, isLoading, isError, refetch } = useListAppointments(
    { date: todayStr },
    { query: { queryKey: getListAppointmentsQueryKey({ date: todayStr }) } }
  );

  const updateAppointment = useUpdateAppointment();

  // Auto-refresh every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey({ date: todayStr }) });
    }, 5000);
    return () => clearInterval(interval);
  }, [queryClient, todayStr]);

  /** Atomic arrive: server decides waiting vs in_examination */
  const handleArrive = async (id: number) => {
    setArrivingId(id);
    try {
      const res = await fetch(`/api/appointments/${id}/arrive`, { method: "POST" });
      if (!res.ok) throw new Error(await res.text());
      const { autoAdvanced } = await res.json() as { autoAdvanced: boolean };
      queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey({ date: todayStr }) });
      if (autoAdvanced) {
        toast("🔔 تم إرسال المريض مباشرة للكشف — الغرفة كانت فاضية", {
          duration: 5000,
          style: { background: "#0f766e", color: "#fff" },
        });
      } else {
        toast.success("تم تسجيل وصول المريض — في الانتظار");
      }
    } catch {
      toast.error("حدث خطأ أثناء تسجيل الوصول");
    } finally {
      setArrivingId(null);
    }
  };

  const changeStatus = (id: number, status: AppointmentStatus, label: string) => {
    updateAppointment.mutate(
      { id, data: { status } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey({ date: todayStr }) });
          toast.success(label);
        },
        onError: () => toast.error("حدث خطأ"),
      }
    );
  };

  const sorted = [...(appointments ?? [])].sort(
    (a, b) => (statusOrder[a.status as AppointmentStatus] ?? 9) - (statusOrder[b.status as AppointmentStatus] ?? 9)
  );

  const counts = {
    scheduled: sorted.filter(a => a.status === "scheduled").length,
    waiting: sorted.filter(a => a.status === "waiting").length,
    in_examination: sorted.filter(a => a.status === "in_examination").length,
    completed: sorted.filter(a => a.status === "completed").length,
  };

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">السكرتيرة</h1>
          <p className="text-sm text-muted-foreground mt-0.5">إدارة قائمة انتظار اليوم</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2 h-9" onClick={() => refetch()}>
            <RefreshCw className="w-3.5 h-3.5" />
            تحديث
          </Button>
          <Link href="/appointments/new">
            <Button size="sm" className="gap-2 h-9">
              <CalendarDays className="w-3.5 h-3.5" />
              موعد جديد
            </Button>
          </Link>
        </div>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "مجدول",      count: counts.scheduled,      color: "text-blue-600",  bg: "bg-blue-50",  icon: <Clock className="w-4 h-4" /> },
          { label: "في الانتظار", count: counts.waiting,        color: "text-amber-600", bg: "bg-amber-50", icon: <UserCheck className="w-4 h-4" /> },
          { label: "في الكشف",   count: counts.in_examination, color: "text-teal-600",  bg: "bg-teal-50",  icon: <CheckCircle className="w-4 h-4" /> },
          { label: "مكتمل",      count: counts.completed,       color: "text-green-600", bg: "bg-green-50", icon: <CheckCircle className="w-4 h-4" /> },
        ].map(s => (
          <div key={s.label} className={`${s.bg} rounded-2xl p-4 flex items-center gap-3`}>
            <div className={`${s.color}`}>{s.icon}</div>
            <div>
              <p className="text-2xl font-bold">{s.count}</p>
              <p className={`text-xs font-medium ${s.color}`}>{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Queue */}
      <Card className="border-none shadow-sm rounded-2xl">
        <CardHeader className="border-b px-6 py-4">
          <CardTitle className="text-base">قائمة مواعيد اليوم</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
            </div>
          ) : isError ? (
            <div className="py-20 text-center text-destructive/70">
              <AlertCircle className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="font-medium">تعذّر تحميل المواعيد</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
                إعادة المحاولة
              </Button>
            </div>
          ) : sorted.length === 0 ? (
            <div className="py-20 text-center text-muted-foreground">
              <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p>لا توجد مواعيد لليوم</p>
            </div>
          ) : (
            <div className="divide-y">
              <AnimatePresence initial={false}>
                {sorted.map((appt, i) => (
                  <motion.div
                    key={appt.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, delay: i * 0.03 }}
                    className={`flex items-center gap-4 px-6 py-4 transition-colors ${
                      appt.status === "in_examination" ? "bg-teal-50/60" :
                      appt.status === "waiting" ? "bg-amber-50/40" :
                      appt.status === "completed" ? "bg-muted/30 opacity-70" : "hover:bg-muted/30"
                    }`}
                  >
                    {/* Time */}
                    <div className="w-16 text-center flex-shrink-0">
                      <p className="text-base font-bold text-primary">{formatTime(appt.appointmentDate)}</p>
                    </div>

                    <div className="w-px h-10 bg-border flex-shrink-0" />

                    {/* Patient info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{appt.patientName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {appt.treatmentName ?? "بدون علاج محدد"}
                      </p>
                    </div>

                    {/* Status badge */}
                    <span className={`flex-shrink-0 px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusBadgeColor(appt.status)}`}>
                      {getStatusLabel(appt.status)}
                    </span>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {appt.status === "scheduled" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 px-3 text-xs gap-1.5 border-amber-300 text-amber-700 hover:bg-amber-50"
                          onClick={() => handleArrive(appt.id)}
                          disabled={arrivingId === appt.id}
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          {arrivingId === appt.id ? "..." : "وصل"}
                        </Button>
                      )}
                      {appt.status === "waiting" && (
                        <Button
                          size="sm"
                          className="h-8 px-3 text-xs gap-1.5 bg-teal-600 hover:bg-teal-700"
                          onClick={() => changeStatus(appt.id, "in_examination", "تم استدعاء المريض للكشف")}
                          disabled={updateAppointment.isPending}
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          استدعِ
                        </Button>
                      )}
                      {appt.status === "in_examination" && (
                        <>
                          <span className="text-xs text-teal-700 font-medium px-2 py-1 bg-teal-100 rounded-full">
                            جاري الكشف...
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-3 text-xs gap-1.5 border-amber-300 text-amber-700 hover:bg-amber-50"
                            onClick={() => changeStatus(appt.id, "waiting", "تم نقل المريض للانتظار")}
                            disabled={updateAppointment.isPending}
                            title="نقل للانتظار"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            نقل للانتظار
                          </Button>
                        </>
                      )}
                      {(appt.status === "scheduled" || appt.status === "waiting") && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2 text-xs text-orange-600 hover:bg-orange-50"
                            onClick={() => changeStatus(appt.id, "no_show", "سُجّل كغائب")}
                            disabled={updateAppointment.isPending}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 px-2 text-xs text-red-600 hover:bg-red-50"
                            onClick={() => changeStatus(appt.id, "cancelled", "تم إلغاء الموعد")}
                            disabled={updateAppointment.isPending}
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
