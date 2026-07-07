import { useGetDashboardStats, useGetTodayAppointments, useGetRecentPatients } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, CalendarDays, Wallet, ActivitySquare, Plus, ArrowLeft } from "lucide-react";
import { formatCurrency, formatTime, getStatusBadgeColor, getStatusLabel } from "@/lib/formatters";
import { motion, type Variants } from "framer-motion";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 320, damping: 28, delay: i * 0.07 },
  }),
};

const slideIn: Variants = {
  hidden: { opacity: 0, x: 24 },
  show: (i: number = 0) => ({
    opacity: 1,
    x: 0,
    transition: { type: "spring" as const, stiffness: 280, damping: 26, delay: i * 0.06 },
  }),
};

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: appointments, isLoading: appointmentsLoading } = useGetTodayAppointments();
  const { data: patients, isLoading: patientsLoading } = useGetRecentPatients();

  const statCards = statsLoading || !stats
    ? null
    : [
        {
          label: "إجمالي المرضى",
          value: stats.totalPatients,
          sub: "+12% من الشهر الماضي",
          color: "bg-sky-500",
          bg: "bg-sky-50 dark:bg-sky-900/20",
          text: "text-sky-600 dark:text-sky-400",
          icon: <Users className="h-5 w-5" />,
        },
        {
          label: "مواعيد اليوم",
          value: stats.todayAppointments,
          sub: `${stats.pendingAppointments} في الانتظار`,
          color: "bg-emerald-500",
          bg: "bg-emerald-50 dark:bg-emerald-900/20",
          text: "text-emerald-600 dark:text-emerald-400",
          icon: <CalendarDays className="h-5 w-5" />,
        },
        {
          label: "إيرادات الشهر",
          value: formatCurrency(stats.monthlyRevenue),
          sub: `${stats.completedThisMonth} جلسة مكتملة`,
          color: "bg-violet-500",
          bg: "bg-violet-50 dark:bg-violet-900/20",
          text: "text-violet-600 dark:text-violet-400",
          icon: <Wallet className="h-5 w-5" />,
        },
        {
          label: "مواعيد ملغية",
          value: stats.cancelledThisMonth,
          sub: "خلال هذا الشهر",
          color: "bg-rose-500",
          bg: "bg-rose-50 dark:bg-rose-900/20",
          text: "text-rose-600 dark:text-rose-400",
          icon: <ActivitySquare className="h-5 w-5" />,
        },
      ];

  return (
    <div className="flex flex-col h-full gap-6 pb-6">

      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-foreground leading-tight">لوحة التحكم</h1>
          <p className="text-muted-foreground text-sm mt-0.5">مرحباً بك — نظرة عامة على نشاط العيادة</p>
        </div>
        <Link href="/appointments/new">
          <Button className="gap-2 rounded-full px-5 shadow-sm">
            <Plus className="w-4 h-4" />
            حجز موعد جديد
          </Button>
        </Link>
      </div>

      {/* ── Stats row ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 flex-shrink-0">
        {statsLoading
          ? [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 rounded-2xl" />)
          : statCards?.map((card, i) => (
              <motion.div key={card.label} variants={fadeUp} custom={i} initial="hidden" animate="show">
                <Card className="border-none shadow-sm rounded-2xl overflow-hidden relative">
                  <div className={`absolute inset-y-0 right-0 w-1.5 ${card.color}`} />
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${card.bg} ${card.text} flex-shrink-0`}>
                      {card.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground truncate">{card.label}</p>
                      <p className="text-2xl font-bold leading-tight">{card.value}</p>
                      <p className={`text-xs mt-0.5 ${card.text} font-medium truncate`}>{card.sub}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
      </div>

      {/* ── Split panels ───────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 min-h-0">

        {/* Left panel — Today's appointments */}
        <Card className="border-none shadow-sm rounded-2xl flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between border-b px-5 py-4 flex-shrink-0">
            <div>
              <CardTitle className="text-base font-semibold">مواعيد اليوم</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">الجدول الزمني للعيادة</p>
            </div>
            <Link href="/appointments">
              <Button variant="ghost" size="sm" className="text-primary gap-1 text-xs h-8 px-2">
                عرض الكل
                <ArrowLeft className="w-3 h-3" />
              </Button>
            </Link>
          </CardHeader>

          <CardContent className="p-0 overflow-y-auto flex-1">
            {appointmentsLoading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
              </div>
            ) : appointments && appointments.length > 0 ? (
              <div className="divide-y">
                {appointments.map((appt, i) => (
                  <motion.div
                    key={appt.id}
                    variants={slideIn}
                    custom={i}
                    initial="hidden"
                    animate="show"
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/40 transition-colors"
                  >
                    {/* Time bubble */}
                    <div className="flex-shrink-0 w-14 text-center bg-primary/8 rounded-xl py-1.5">
                      <p className="text-sm font-bold text-primary leading-tight">
                        {formatTime(appt.appointmentDate)}
                      </p>
                    </div>

                    {/* Divider */}
                    <div className="w-px h-9 bg-border flex-shrink-0" />

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{appt.patientName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {appt.treatmentName ?? "بدون علاج محدد"}
                      </p>
                    </div>

                    {/* Status */}
                    <span className={`flex-shrink-0 px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusBadgeColor(appt.status)}`}>
                      {getStatusLabel(appt.status)}
                    </span>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full py-16 text-center text-muted-foreground">
                <CalendarDays className="w-10 h-10 mb-3 opacity-25" />
                <p className="text-sm">لا توجد مواعيد لليوم</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right panel — Recent patients */}
        <Card className="border-none shadow-sm rounded-2xl flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between border-b px-5 py-4 flex-shrink-0">
            <div>
              <CardTitle className="text-base font-semibold">أحدث المرضى</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">المرضى المسجلين مؤخراً</p>
            </div>
            <Link href="/patients">
              <Button variant="ghost" size="sm" className="text-primary gap-1 text-xs h-8 px-2">
                عرض الكل
                <ArrowLeft className="w-3 h-3" />
              </Button>
            </Link>
          </CardHeader>

          <CardContent className="p-0 overflow-y-auto flex-1">
            {patientsLoading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
              </div>
            ) : patients && patients.length > 0 ? (
              <div className="divide-y">
                {patients.map((patient, i) => (
                  <motion.div
                    key={patient.id}
                    variants={slideIn}
                    custom={i}
                    initial="hidden"
                    animate="show"
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/40 transition-colors"
                  >
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm flex-shrink-0">
                      {patient.fullName.charAt(0)}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <Link href={`/patients/${patient.id}`}>
                        <p className="font-medium text-sm truncate hover:text-primary transition-colors cursor-pointer">
                          {patient.fullName}
                        </p>
                      </Link>
                      <p className="text-xs text-muted-foreground mt-0.5">{patient.phone}</p>
                    </div>

                    {/* Action */}
                    <Button variant="outline" size="sm" asChild className="flex-shrink-0 h-7 px-3 text-xs rounded-full">
                      <Link href={`/patients/${patient.id}`}>الملف</Link>
                    </Button>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full py-16 text-center text-muted-foreground">
                <Users className="w-10 h-10 mb-3 opacity-25" />
                <p className="text-sm">لا يوجد مرضى مسجلون</p>
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
