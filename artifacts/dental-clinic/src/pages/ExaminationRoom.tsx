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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getStatusBadgeColor, getStatusLabel, formatDate, formatTime } from "@/lib/formatters";
import { motion, AnimatePresence } from "framer-motion";
import { Stethoscope, RefreshCw, CheckCircle, Clock, User, Phone, AlertCircle, Calendar, FileText, CreditCard } from "lucide-react";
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
      {/* Patient card */}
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

      {/* Previous visits */}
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
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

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

  // Current patient = the one in_examination (or first waiting)
  const current = allAppts?.find(a => a.status === "in_examination")
    ?? allAppts?.find(a => a.status === "waiting");

  const waiting = allAppts?.filter(a => a.status === "waiting") ?? [];
  const completed = allAppts?.filter(a => a.status === "completed") ?? [];

  const form = useForm<CompleteForm>({
    resolver: zodResolver(completeSchema),
    defaultValues: { notes: "", cost: undefined, paymentMethod: "cash" },
  });

  // Track previous patient to detect new arrivals
  const prevPatientId = useRef<number | null>(null);
  const [newArrival, setNewArrival] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  useEffect(() => {
    const currentId = current?.id ?? null;
    if (
      currentId !== null &&
      prevPatientId.current !== currentId &&
      prevPatientId.current !== null // skip initial mount
    ) {
      // New patient just entered examination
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
    form.reset({ notes: current?.notes ?? "", cost: current?.cost ?? undefined, treatmentId: current?.treatmentId ?? undefined, paymentMethod: "cash" });
  }, [current?.id]);

  // Auto-refresh every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey({ date: todayStr }) });
    }, 5000);
    return () => clearInterval(interval);
  }, [queryClient, todayStr]);

  const handleComplete = async (data: CompleteForm) => {
    if (!current) return;

    try {
      await new Promise<void>((resolve, reject) =>
        updateAppointment.mutate(
          {
            id: current.id,
            data: {
              status: "completed",
              notes: data.notes,
              cost: data.cost,
              treatmentId: data.treatmentId || undefined,
            },
          },
          { onSuccess: () => resolve(), onError: (err) => reject(err) }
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
            {
              data: {
                patientId: current.patientId,
                appointmentId: current.id,
                amount: data.paymentAmount!,
                method: data.paymentMethod ?? "cash",
              },
            },
            { onSuccess: () => resolve(), onError: (err) => reject(err) }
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

    // Show printable receipt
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

  return (
    <div className="flex flex-col gap-6 pb-8 h-full">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-teal-600 text-white p-2 rounded-xl">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">غرفة الكشف</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {waiting.length > 0 ? `${waiting.length} مريض في الانتظار` : "لا يوجد مرضى في الانتظار"}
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
      ) : !current ? (
        <Card className="border-none shadow-sm rounded-2xl">
          <CardContent className="py-24 text-center">
            <Stethoscope className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p className="text-lg font-medium text-muted-foreground">لا يوجد مريض حالياً</p>
            <p className="text-sm text-muted-foreground mt-1">
              انتظر حتى تستدعي السكرتيرة مريضاً للكشف
            </p>
            <Link href="/secretary">
              <Button variant="outline" className="mt-6">فتح شاشة السكرتيرة</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1 min-h-0">
          {/* Left: patient info */}
          <div className="lg:col-span-1">
            <PatientPanel patientId={current.patientId} />
          </div>

          {/* Right: examination panel */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            {/* Current appointment header */}
            <Card className={`border-none shadow-sm rounded-2xl border-r-4 border-r-teal-500 transition-all duration-500 ${newArrival ? "ring-2 ring-teal-400 ring-offset-2 shadow-teal-200 shadow-lg" : ""}`}>
              <CardContent className="p-5 flex items-center gap-4">
                <div className="flex-shrink-0 w-14 h-14 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-xl font-bold">
                  {current.patientName?.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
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
                    {current.treatmentName && (
                      <span className="truncate">{current.treatmentName}</span>
                    )}
                  </div>
                </div>

                {/* Quick-complete button */}
                <Button
                  className="flex-shrink-0 gap-2 bg-green-600 hover:bg-green-700 h-10 px-4"
                  onClick={() => form.handleSubmit(handleComplete)()}
                  disabled={updateAppointment.isPending || createPayment.isPending}
                >
                  <CheckCircle className="w-4 h-4" />
                  إنهاء الجلسة
                </Button>
              </CardContent>
            </Card>

            {/* Completion form */}
            <Card className="border-none shadow-sm rounded-2xl flex-1">
              <CardHeader className="border-b py-4 px-6">
                <CardTitle className="text-base">تفاصيل الجلسة</CardTitle>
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
                              className="resize-none min-h-[90px]"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Cost + Payment */}
                    <div className="grid grid-cols-3 gap-3">
                      <FormField
                        control={form.control}
                        name="cost"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>التكلفة (ج.م)</FormLabel>
                            <FormControl>
                              <Input type="number" placeholder="0" {...field} />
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
                              <Input type="number" placeholder="0" {...field} />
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
                            <Select value={field.value} onValueChange={field.onChange}>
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

      {/* Print receipt dialog */}
      {receipt && (
        <PrintReceipt
          open={!!receipt}
          onClose={() => setReceipt(null)}
          data={receipt}
        />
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
            <div className="flex gap-0 divide-x divide-x-reverse overflow-x-auto">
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
