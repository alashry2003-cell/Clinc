import {
  useListAppointments,
  useUpdateAppointment,
  useGetPatient,
  useGetPatientAppointments,
  useCreatePayment,
  useListTreatments,
  getListAppointmentsQueryKey,
  getListPaymentsQueryKey,
  getGetPatientQueryKey,
  getGetPatientAppointmentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getStatusBadgeColor, getStatusLabel, formatDate, formatTime } from "@/lib/formatters";
import { motion, AnimatePresence } from "framer-motion";
import {
  Stethoscope, RefreshCw, CheckCircle, Clock, User, Phone,
  AlertCircle, Calendar, FileText, ArrowRightLeft, XCircle,
  Ban, ChevronLeft, CreditCard, Users,
} from "lucide-react";
import { Link } from "wouter";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PrintReceipt, type ReceiptData } from "@/components/PrintReceipt";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const toOptionalNumber = z.preprocess(
  v => (v === "" || v === null || v === undefined ? undefined : Number(v)),
  z.number().min(0).optional()
);

const completeSchema = z.object({
  notes: z.string().optional(),
  cost: toOptionalNumber,
  treatmentId: toOptionalNumber,
  paymentAmount: toOptionalNumber,
  paymentMethod: z.enum(["cash", "card", "transfer"]).optional(),
});
type CompleteForm = z.infer<typeof completeSchema>;

type AppointmentStatus = "scheduled" | "waiting" | "in_examination" | "completed" | "cancelled" | "no_show";

/* ─── Patient panel (left column) ─── */
function PatientPanel({ patientId }: { patientId: number }) {
  const { data: patient, isLoading } = useGetPatient(patientId, {
    query: { enabled: !!patientId, queryKey: getGetPatientQueryKey(patientId) },
  });
  const { data: history } = useGetPatientAppointments(patientId, {
    query: { enabled: !!patientId, queryKey: getGetPatientAppointmentsQueryKey(patientId) },
  });

  const prevCompleted = history?.filter(a => a.status === "completed") ?? [];

  if (isLoading) return <Skeleton className="h-full rounded-2xl" />;
  if (!patient) return null;

  return (
    <div className="flex flex-col gap-4 h-full">
      <Card className="border-none shadow-sm rounded-2xl">
        <CardHeader className="pb-3 border-b">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center text-lg font-bold">
              {patient.fullName.charAt(0)}
            </div>
            <div>
              <CardTitle className="text-base">{patient.fullName}</CardTitle>
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                <Phone className="w-3 h-3" />
                {patient.phone}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4 space-y-3 text-sm">
          {patient.dateOfBirth && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <User className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{formatDate(patient.dateOfBirth)}</span>
            </div>
          )}
          {patient.medicalHistory && (
            <div className="flex gap-2">
              <FileText className="w-3.5 h-3.5 flex-shrink-0 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-0.5">التاريخ المرضي</p>
                <p className="text-xs leading-relaxed">{patient.medicalHistory}</p>
              </div>
            </div>
          )}
          {patient.allergies && patient.allergies !== "لا يوجد" && (
            <div className="flex gap-2 bg-red-50 rounded-lg p-2">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 text-red-500 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-red-700 mb-0.5">حساسية</p>
                <p className="text-xs text-red-600">{patient.allergies}</p>
              </div>
            </div>
          )}
          <Link href={`/patients/${patient.id}`}>
            <Button variant="outline" size="sm" className="w-full h-8 text-xs mt-2">
              فتح الملف الكامل
            </Button>
          </Link>
        </CardContent>
      </Card>

      {prevCompleted.length > 0 && (
        <Card className="border-none shadow-sm rounded-2xl flex-1 overflow-hidden">
          <CardHeader className="pb-2 border-b py-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              الزيارات السابقة ({prevCompleted.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-y-auto max-h-52">
            <div className="divide-y">
              {prevCompleted.slice(0, 8).map(a => (
                <div key={a.id} className="px-4 py-2.5">
                  <div className="flex justify-between items-start">
                    <p className="text-xs font-medium">{a.treatmentName ?? "زيارة"}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(a.appointmentDate)}</p>
                  </div>
                  {a.notes && <p className="text-xs text-muted-foreground mt-0.5 truncate">{a.notes}</p>}
                  {a.cost && <p className="text-xs text-green-600 mt-0.5">{a.cost} ج.م</p>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/* ─── Main page ─── */
export default function ExaminationRoom() {
  const queryClient = useQueryClient();
  const todayStr = new Date().toISOString().slice(0, 10);

  const { data: allAppts, isLoading, isError, refetch } = useListAppointments(
    { date: todayStr },
    { query: { queryKey: getListAppointmentsQueryKey({ date: todayStr }) } }
  );

  const { data: treatments } = useListTreatments();
  const updateAppointment = useUpdateAppointment();
  const createPayment = useCreatePayment();

  const current   = allAppts?.find(a => a.status === "in_examination");
  const waiting   = allAppts?.filter(a => a.status === "waiting") ?? [];
  const completed = allAppts?.filter(a => a.status === "completed") ?? [];

  const form = useForm<CompleteForm>({
    resolver: zodResolver(completeSchema),
    defaultValues: { notes: "", cost: undefined, paymentAmount: undefined, paymentMethod: "cash" },
  });

  const prevPatientId = useRef<number | null>(null);
  const [newArrival, setNewArrival] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [callingId, setCallingId] = useState<number | null>(null);

  // Detect new patient arrival → toast + ring
  useEffect(() => {
    const currentId = current?.id ?? null;
    if (currentId !== null && prevPatientId.current !== null && prevPatientId.current !== currentId) {
      setNewArrival(true);
      toast("🔔 مريض جديد في غرفة الكشف", {
        description: current?.patientName,
        duration: 6000,
        style: { background: "#0f766e", color: "#fff", borderColor: "#0f766e" },
      });
      setTimeout(() => setNewArrival(false), 2500);
    }
    prevPatientId.current = currentId;
  }, [current?.id]);

  // Reset form when patient changes
  useEffect(() => {
    form.reset({
      notes: current?.notes ?? "",
      cost: current?.cost ?? undefined,
      treatmentId: current?.treatmentId ?? undefined,
      paymentMethod: "cash",
      paymentAmount: undefined,
    });
  }, [current?.id]);

  // Auto-refresh every 5 s
  useEffect(() => {
    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey({ date: todayStr }) });
    }, 5000);
    return () => clearInterval(interval);
  }, [queryClient, todayStr]);

  /* ── Status change helper ── */
  const changeStatus = (id: number, status: AppointmentStatus, label: string) => {
    updateAppointment.mutate(
      { id, data: { status } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey({ date: todayStr }) });
          toast.success(label);
        },
        onError: () => toast.error("حدث خطأ أثناء تغيير الحالة"),
      }
    );
  };

  /* ── Call waiting patient → in_examination ── */
  const callPatient = async (id: number) => {
    if (current) {
      toast.error("يوجد مريض في الكشف حالياً — أنهِ الجلسة أولاً");
      return;
    }
    setCallingId(id);
    try {
      const res = await fetch(`/api/appointments/${id}/arrive`, { method: "POST" });
      if (!res.ok) throw new Error();
      queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey({ date: todayStr }) });
      toast.success("تم استدعاء المريض للكشف");
    } catch {
      toast.error("حدث خطأ أثناء الاستدعاء");
    } finally {
      setCallingId(null);
    }
  };

  /* ── Complete session ── */
  const handleComplete = async (data: CompleteForm) => {
    if (!current) return;

    try {
      await new Promise<void>((resolve, reject) =>
        updateAppointment.mutate(
          { id: current.id, data: { status: "completed", notes: data.notes, cost: data.cost, treatmentId: data.treatmentId || undefined } },
          { onSuccess: () => resolve(), onError: err => reject(err) }
        )
      );
    } catch {
      toast.error("فشل تحديث الموعد — لم يتم حفظ الجلسة");
      return;
    }

    if (data.paymentAmount && data.paymentAmount > 0) {
      try {
        await new Promise<void>((resolve, reject) =>
          createPayment.mutate(
            { data: { patientId: current.patientId, appointmentId: current.id, amount: data.paymentAmount!, method: data.paymentMethod ?? "cash" } },
            { onSuccess: () => resolve(), onError: err => reject(err) }
          )
        );
      } catch {
        toast.warning("اكتملت الجلسة، لكن فشل تسجيل الدفع — سجّله يدوياً");
      }
    }

    queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey({ date: todayStr }) });
    queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
    if (current.patientId) {
      queryClient.invalidateQueries({ queryKey: getGetPatientAppointmentsQueryKey(current.patientId) });
    }
    toast.success("اكتملت الجلسة بنجاح");

    const selectedTreatment = treatments?.find(t => t.id === data.treatmentId);
    setReceipt({
      patientName: current.patientName ?? "",
      treatmentName: selectedTreatment?.name ?? current.treatmentName,
      appointmentDate: current.appointmentDate,
      notes: data.notes,
      cost: data.cost,
      paymentAmount: data.paymentAmount,
      paymentMethod: data.paymentMethod,
    });
    form.reset();
  };

  /* ─── RENDER ─── */
  return (
    <div className="flex flex-col gap-5 pb-8">

      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-teal-600 text-white p-2 rounded-xl">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">غرفة الكشف</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {current
                ? `جاري كشف: ${current.patientName}`
                : waiting.length > 0
                  ? `${waiting.length} في الانتظار — الغرفة فاضية`
                  : "لا يوجد مرضى"}
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" className="gap-2 h-9" onClick={() => refetch()}>
          <RefreshCw className="w-3.5 h-3.5" />
          تحديث
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-96 col-span-1 rounded-2xl" />
          <Skeleton className="h-96 col-span-2 rounded-2xl" />
        </div>
      ) : (
        <>
          {/* ── Waiting queue (always visible when there are waiting patients) ── */}
          <AnimatePresence>
            {waiting.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                <Card className="border-none shadow-sm rounded-2xl">
                  <CardHeader className="border-b py-3 px-6">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Users className="w-4 h-4 text-amber-600" />
                      <span>قائمة الانتظار</span>
                      <Badge variant="secondary" className="bg-amber-100 text-amber-700 text-xs">
                        {waiting.length}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="divide-y">
                      {waiting.map((appt, i) => (
                        <div key={appt.id} className="flex items-center gap-4 px-6 py-3">
                          <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-700 text-xs flex items-center justify-center font-bold flex-shrink-0">
                            {i + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold truncate">{appt.patientName}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {appt.treatmentName ?? "بدون علاج محدد"} · {formatTime(appt.appointmentDate)}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            className="h-8 px-3 text-xs gap-1.5 bg-teal-600 hover:bg-teal-700 flex-shrink-0"
                            onClick={() => callPatient(appt.id)}
                            disabled={!!current || callingId === appt.id}
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            {callingId === appt.id ? "..." : "استدعِ"}
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── No current patient ── */}
          {!current ? (
            <Card className="border-none shadow-sm rounded-2xl">
              <CardContent className="py-20 text-center">
                <Stethoscope className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p className="text-lg font-medium text-muted-foreground">الغرفة فاضية</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {waiting.length > 0
                    ? "اضغط «استدعِ» على أحد المرضى أعلاه لإدخاله"
                    : "لا يوجد مرضى في الانتظار"}
                </p>
              </CardContent>
            </Card>
          ) : (
            /* ── Current patient layout ── */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

              {/* Left: patient info */}
              <div className="lg:col-span-1">
                <PatientPanel patientId={current.patientId} />
              </div>

              {/* Right: controls */}
              <div className="lg:col-span-2 flex flex-col gap-4">

                {/* ── Patient header + status controls ── */}
                <Card className={`border-none shadow-sm rounded-2xl border-r-4 border-r-teal-500 transition-all duration-500 ${newArrival ? "ring-2 ring-teal-400 ring-offset-2 shadow-teal-200 shadow-lg" : ""}`}>
                  <CardContent className="p-5">
                    <div className="flex items-center gap-4">
                      <div className="flex-shrink-0 w-14 h-14 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-xl font-bold">
                        {current.patientName?.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-lg font-bold truncate">{current.patientName}</p>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusBadgeColor(current.status)}`}>
                            {getStatusLabel(current.status)}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {formatTime(current.appointmentDate)}
                          </span>
                          {current.treatmentName && <span className="truncate">{current.treatmentName}</span>}
                        </div>
                      </div>
                    </div>

                    {/* Status action buttons */}
                    <div className="flex items-center gap-2 mt-4 pt-4 border-t flex-wrap">
                      <span className="text-xs text-muted-foreground font-medium ml-1">تغيير الحالة:</span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 px-3 text-xs gap-1.5 border-amber-300 text-amber-700 hover:bg-amber-50"
                        onClick={() => changeStatus(current.id, "waiting", "تم إرجاع المريض للانتظار")}
                        disabled={updateAppointment.isPending}
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        إرجاع للانتظار
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 px-3 text-xs gap-1.5 border-orange-300 text-orange-700 hover:bg-orange-50"
                        onClick={() => changeStatus(current.id, "no_show", "سُجّل المريض كغائب")}
                        disabled={updateAppointment.isPending}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        غائب
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 px-3 text-xs gap-1.5 border-red-300 text-red-700 hover:bg-red-50"
                        onClick={() => changeStatus(current.id, "cancelled", "تم إلغاء الموعد")}
                        disabled={updateAppointment.isPending}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        إلغاء
                      </Button>
                      <div className="flex-1" />
                      <Button
                        className="h-8 px-4 text-xs gap-1.5 bg-green-600 hover:bg-green-700"
                        onClick={() => form.handleSubmit(handleComplete)()}
                        disabled={updateAppointment.isPending || createPayment.isPending}
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        إنهاء الجلسة
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* ── Session form: treatment + notes + payment ── */}
                <Card className="border-none shadow-sm rounded-2xl flex-1">
                  <CardHeader className="border-b py-4 px-6">
                    <CardTitle className="text-base flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      تفاصيل الجلسة
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(handleComplete)} className="space-y-5">

                        {/* Treatment */}
                        <FormField
                          control={form.control}
                          name="treatmentId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>العلاج المُقدَّم</FormLabel>
                              <Select
                                value={field.value?.toString() ?? ""}
                                onValueChange={v => field.onChange(Number(v))}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="اختر العلاج" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {treatments?.map(t => (
                                    <SelectItem key={t.id} value={t.id.toString()}>
                                      {t.name} — {t.cost} ج.م
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />

                        {/* Notes */}
                        <FormField
                          control={form.control}
                          name="notes"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>ملاحظات الطبيب</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="أدخل ملاحظات الجلسة، التشخيص، التوصيات..."
                                  className="resize-none min-h-[80px]"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* Payment section */}
                        <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
                          <p className="text-xs font-semibold text-muted-foreground flex items-center gap-2 uppercase tracking-wide">
                            <CreditCard className="w-3.5 h-3.5" />
                            الدفع
                          </p>
                          <div className="grid grid-cols-3 gap-3">
                            <FormField
                              control={form.control}
                              name="cost"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>التكلفة (ج.م)</FormLabel>
                                  <FormControl>
                                    <Input type="number" min={0} placeholder="0"
                                      value={field.value ?? ""}
                                      onChange={e => field.onChange(e.target.value)}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="paymentAmount"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>المبلغ المدفوع</FormLabel>
                                  <FormControl>
                                    <Input type="number" min={0} placeholder="0"
                                      value={field.value ?? ""}
                                      onChange={e => field.onChange(e.target.value)}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="paymentMethod"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>طريقة الدفع</FormLabel>
                                  <Select value={field.value ?? "cash"} onValueChange={field.onChange}>
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="cash">نقد</SelectItem>
                                      <SelectItem value="card">بطاقة</SelectItem>
                                      <SelectItem value="transfer">تحويل</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>

                        <Button
                          type="submit"
                          className="w-full gap-2 bg-teal-600 hover:bg-teal-700 h-11 text-base"
                          disabled={updateAppointment.isPending || createPayment.isPending}
                        >
                          <CheckCircle className="w-5 h-5" />
                          إنهاء الجلسة وتسجيل الدفع
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </>
      )}

      {/* Print receipt */}
      {receipt && (
        <PrintReceipt open={!!receipt} onClose={() => setReceipt(null)} data={receipt} />
      )}

      {/* Completed today */}
      {completed.length > 0 && (
        <Card className="border-none shadow-sm rounded-2xl flex-shrink-0">
          <CardHeader className="border-b py-3 px-6">
            <CardTitle className="text-sm flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600" />
              مكتملون اليوم ({completed.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="flex divide-x divide-x-reverse overflow-x-auto">
              {completed.map(a => (
                <div key={a.id} className="flex-shrink-0 px-5 py-3 text-center min-w-[120px]">
                  <p className="text-sm font-medium truncate">{a.patientName}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{formatTime(a.appointmentDate)}</p>
                  {a.cost && <p className="text-xs text-green-600 font-medium mt-0.5">{a.cost} ج.م</p>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
