import { useGetDashboardStats, useGetTodayAppointments, useGetRecentPatients } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, CalendarDays, Wallet, ActivitySquare } from "lucide-react";
import { formatCurrency, formatTime, getStatusBadgeColor, getStatusLabel } from "@/lib/formatters";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: appointments, isLoading: appointmentsLoading } = useGetTodayAppointments();
  const { data: patients, isLoading: patientsLoading } = useGetRecentPatients();

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-foreground">مرحباً بك د. أحمد 👋</h1>
          <p className="text-muted-foreground mt-2 text-lg">إليك نظرة عامة على نشاط العيادة اليوم.</p>
        </div>
        <Link href="/appointments/new">
          <Button className="gap-2 shadow-md hover:shadow-lg transition-all rounded-full px-6">
            <CalendarDays className="w-4 h-4" />
            <span>حجز موعد جديد</span>
          </Button>
        </Link>
      </div>

      {statsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      ) : stats ? (
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          <motion.div variants={itemVariants}>
            <Card className="border-none shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
              <div className="absolute top-0 right-0 w-2 h-full bg-blue-500" />
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">إجمالي المرضى</CardTitle>
                <div className="bg-blue-50 text-blue-500 p-2 rounded-lg">
                  <Users className="h-5 w-5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.totalPatients}</div>
                <p className="text-xs text-muted-foreground mt-2">+12% من الشهر الماضي</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants}>
            <Card className="border-none shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
              <div className="absolute top-0 right-0 w-2 h-full bg-emerald-500" />
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">مواعيد اليوم</CardTitle>
                <div className="bg-emerald-50 text-emerald-500 p-2 rounded-lg">
                  <CalendarDays className="h-5 w-5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.todayAppointments}</div>
                <p className="text-xs text-emerald-600 mt-2 font-medium">{stats.pendingAppointments} في الانتظار</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants}>
            <Card className="border-none shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
              <div className="absolute top-0 right-0 w-2 h-full bg-violet-500" />
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">إيرادات الشهر</CardTitle>
                <div className="bg-violet-50 text-violet-500 p-2 rounded-lg">
                  <Wallet className="h-5 w-5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{formatCurrency(stats.monthlyRevenue)}</div>
                <p className="text-xs text-muted-foreground mt-2">عن طريق {stats.completedThisMonth} جلسة</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants}>
            <Card className="border-none shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
              <div className="absolute top-0 right-0 w-2 h-full bg-rose-500" />
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">مواعيد ملغية</CardTitle>
                <div className="bg-rose-50 text-rose-500 p-2 rounded-lg">
                  <ActivitySquare className="h-5 w-5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.cancelledThisMonth}</div>
                <p className="text-xs text-muted-foreground mt-2">خلال هذا الشهر</p>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="border-none shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
            <div>
              <CardTitle className="text-xl">مواعيد اليوم</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">الجدول الزمني للعيادة</p>
            </div>
            <Link href="/appointments" className="text-sm text-primary hover:underline font-medium">
              عرض الكل
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {appointmentsLoading ? (
              <div className="p-4 space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : appointments && appointments.length > 0 ? (
              <div className="divide-y">
                {appointments.map((appointment, i) => (
                  <motion.div 
                    key={appointment.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 text-center">
                        <div className="text-lg font-bold text-primary">{formatTime(appointment.appointmentDate)}</div>
                      </div>
                      <div className="w-px h-10 bg-border"></div>
                      <div>
                        <div className="font-medium text-foreground">{appointment.patientName}</div>
                        <div className="text-sm text-muted-foreground mt-1">{appointment.treatmentName}</div>
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusBadgeColor(appointment.status)}`}>
                      {getStatusLabel(appointment.status)}
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                لا توجد مواعيد متبقية لليوم.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
            <div>
              <CardTitle className="text-xl">أحدث المرضى</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">المرضى المسجلين مؤخراً</p>
            </div>
            <Link href="/patients" className="text-sm text-primary hover:underline font-medium">
              عرض الكل
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {patientsLoading ? (
              <div className="p-4 space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : patients && patients.length > 0 ? (
              <div className="divide-y">
                {patients.map((patient, i) => (
                  <motion.div 
                    key={patient.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                        {patient.fullName.charAt(0)}
                      </div>
                      <div>
                        <Link href={`/patients/${patient.id}`} className="font-medium text-foreground hover:text-primary transition-colors">
                          {patient.fullName}
                        </Link>
                        <div className="text-sm text-muted-foreground">{patient.phone}</div>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/patients/${patient.id}`}>الملف</Link>
                    </Button>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                لا يوجد مرضى مسجلين.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
