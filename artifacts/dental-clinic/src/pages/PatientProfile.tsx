import { useGetPatient, useGetPatientAppointments, getGetPatientQueryKey, getGetPatientAppointmentsQueryKey } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, formatTime, getStatusBadgeColor, getStatusLabel, getGenderLabel } from "@/lib/formatters";
import { User, Phone, MapPin, Calendar, Clock, Edit, ArrowRight, FileText, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function PatientProfile() {
  const params = useParams();
  const id = Number(params.id);
  
  const { data: patient, isLoading: patientLoading } = useGetPatient(id, {
    query: { enabled: !!id, queryKey: getGetPatientQueryKey(id) }
  });
  
  const { data: appointments, isLoading: appointmentsLoading } = useGetPatientAppointments(id, {
    query: { enabled: !!id, queryKey: getGetPatientAppointmentsQueryKey(id) }
  });

  if (patientLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-64 col-span-1" />
          <Skeleton className="h-64 col-span-2" />
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-2xl font-bold mb-2">المريض غير موجود</h2>
        <Link href="/patients"><Button>العودة للقائمة</Button></Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="flex items-center gap-4">
        <Link href="/patients">
          <Button variant="outline" size="icon" className="rounded-full">
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
        <h1 className="text-3xl font-bold text-foreground flex-1">ملف المريض</h1>
        <Link href={`/patients/${id}/edit`}>
          <Button variant="outline" className="gap-2">
            <Edit className="w-4 h-4" />
            تعديل البيانات
          </Button>
        </Link>
        <Link href={`/appointments/new?patientId=${id}`}>
          <Button className="gap-2">
            <Calendar className="w-4 h-4" />
            حجز موعد
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Personal Info Card */}
        <Card className="col-span-1 border-none shadow-sm">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto w-24 h-24 rounded-full bg-primary/10 text-primary flex items-center justify-center text-3xl font-bold mb-4">
              {patient.fullName.charAt(0)}
            </div>
            <CardTitle className="text-xl">{patient.fullName}</CardTitle>
            <CardDescription className="text-md mt-1">مريض منذ {formatDate(patient.createdAt)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="flex items-center gap-3 text-muted-foreground">
              <Phone className="w-4 h-4 text-primary" />
              <span dir="ltr">{patient.phone}</span>
            </div>
            {patient.dateOfBirth && (
              <div className="flex items-center gap-3 text-muted-foreground">
                <Calendar className="w-4 h-4 text-primary" />
                <span>{formatDate(patient.dateOfBirth)}</span>
              </div>
            )}
            <div className="flex items-center gap-3 text-muted-foreground">
              <User className="w-4 h-4 text-primary" />
              <span>{getGenderLabel(patient.gender)}</span>
            </div>
            {patient.address && (
              <div className="flex items-center gap-3 text-muted-foreground">
                <MapPin className="w-4 h-4 text-primary" />
                <span>{patient.address}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Medical & History Tabs */}
        <Card className="col-span-1 md:col-span-2 border-none shadow-sm">
          <CardContent className="p-0">
            <Tabs defaultValue="medical" className="w-full">
              <TabsList className="w-full justify-start rounded-none border-b bg-transparent p-0">
                <TabsTrigger 
                  value="medical" 
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-4"
                >
                  <FileText className="w-4 h-4 ml-2" />
                  السجل الطبي
                </TabsTrigger>
                <TabsTrigger 
                  value="appointments"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-4"
                >
                  <Clock className="w-4 h-4 ml-2" />
                  تاريخ المواعيد
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="medical" className="p-6 m-0 space-y-6">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    التاريخ الطبي العام
                  </h3>
                  <div className="bg-slate-50 p-4 rounded-xl text-sm min-h-[100px]">
                    {patient.medicalHistory || "لا يوجد تاريخ طبي مسجل."}
                  </div>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-destructive" />
                    الحساسية
                  </h3>
                  <div className="bg-red-50/50 p-4 rounded-xl text-sm min-h-[80px]">
                    {patient.allergies || "لا توجد حساسية مسجلة."}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    ملاحظات أخرى
                  </h3>
                  <div className="bg-slate-50 p-4 rounded-xl text-sm min-h-[80px]">
                    {patient.notes || "لا توجد ملاحظات."}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="appointments" className="p-0 m-0">
                {appointmentsLoading ? (
                  <div className="p-6 space-y-4">
                    {[1, 2].map(i => <Skeleton key={i} className="h-20 w-full" />)}
                  </div>
                ) : appointments && appointments.length > 0 ? (
                  <div className="divide-y">
                    {appointments.map((apt, i) => (
                      <motion.div 
                        key={apt.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="p-6 hover:bg-slate-50 transition-colors flex items-center justify-between"
                      >
                        <div className="flex gap-4">
                          <div className="w-16 text-center border-l pl-4">
                            <div className="text-sm text-muted-foreground">{formatDate(apt.appointmentDate).split(' ')[1]}</div>
                            <div className="text-xl font-bold text-primary">{formatDate(apt.appointmentDate).split(' ')[0]}</div>
                            <div className="text-xs text-muted-foreground mt-1">{formatTime(apt.appointmentDate)}</div>
                          </div>
                          <div>
                            <div className="font-medium text-lg">{apt.treatmentName || "كشف عام"}</div>
                            {apt.notes && <div className="text-sm text-muted-foreground mt-1">{apt.notes}</div>}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <div className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusBadgeColor(apt.status)}`}>
                            {getStatusLabel(apt.status)}
                          </div>
                          {apt.cost && <div className="font-bold">{apt.cost} جنيه</div>}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="p-12 text-center text-muted-foreground">
                    <Calendar className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                    <p>لا توجد مواعيد سابقة لهذا المريض.</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
