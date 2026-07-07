import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useCreateAppointment, useGetAppointment, useUpdateAppointment, useListPatients, useListTreatments, getListAppointmentsQueryKey, getGetAppointmentQueryKey, getGetPatientAppointmentsQueryKey } from "@workspace/api-client-react"
import { useParams, useLocation } from "wouter"
import { toast } from "sonner"
import { useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowRight, Save } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"

const appointmentSchema = z.object({
  patientId: z.coerce.number().min(1, "اختر المريض"),
  treatmentId: z.coerce.number().optional().or(z.literal(0)),
  appointmentDate: z.string().min(1, "حدد تاريخ ووقت الموعد"),
  status: z.enum(["scheduled", "completed", "cancelled", "no_show"]),
  cost: z.coerce.number().optional(),
  notes: z.string().optional(),
})

type AppointmentFormValues = z.infer<typeof appointmentSchema>

export default function AppointmentForm() {
  const params = useParams()
  const isNew = !params.id || params.id === "new"
  const appointmentId = isNew ? 0 : Number(params.id)
  const [locationStr, setLocation] = useLocation()
  
  // Extract patientId from query string if passed from profile page
  const searchParams = new URLSearchParams(window.location.search)
  const initialPatientId = searchParams.get('patientId')
  
  const queryClient = useQueryClient()

  const { data: appointment, isLoading } = useGetAppointment(appointmentId, {
    query: { enabled: !isNew, queryKey: getGetAppointmentQueryKey(appointmentId) }
  })
  
  const { data: patients } = useListPatients()
  const { data: treatments } = useListTreatments()

  const createAppointment = useCreateAppointment()
  const updateAppointment = useUpdateAppointment()

  const form = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      patientId: initialPatientId ? Number(initialPatientId) : 0,
      treatmentId: 0,
      appointmentDate: "",
      status: "scheduled",
      cost: 0,
      notes: "",
    },
  })

  // Watch treatment to auto-fill cost
  const selectedTreatmentId = form.watch("treatmentId")
  useEffect(() => {
    if (selectedTreatmentId && selectedTreatmentId > 0 && isNew) {
      const treatment = treatments?.find(t => t.id === Number(selectedTreatmentId))
      if (treatment) {
        form.setValue("cost", treatment.cost)
      }
    }
  }, [selectedTreatmentId, treatments, form, isNew])

  useEffect(() => {
    if (appointment && !isNew) {
      // Format date for datetime-local input (YYYY-MM-DDThh:mm)
      const dateStr = appointment.appointmentDate ? new Date(appointment.appointmentDate).toISOString().slice(0, 16) : ""
      
      form.reset({
        patientId: appointment.patientId,
        treatmentId: appointment.treatmentId || 0,
        appointmentDate: dateStr,
        status: appointment.status as AppointmentFormValues["status"],
        cost: appointment.cost || 0,
        notes: appointment.notes || "",
      })
    }
  }, [appointment, isNew, form])

  const onSubmit = (data: AppointmentFormValues) => {
    // Clean up data before sending
    const formattedData = {
      patientId: data.patientId,
      appointmentDate: new Date(data.appointmentDate).toISOString(),
      status: data.status as "scheduled" | "completed" | "cancelled" | "no_show",
      treatmentId: data.treatmentId && data.treatmentId > 0 ? data.treatmentId : undefined,
      cost: data.cost && data.cost > 0 ? data.cost : undefined,
      notes: data.notes || undefined,
    }

    if (isNew) {
      createAppointment.mutate({ data: formattedData }, {
        onSuccess: () => {
          toast.success("تم حجز الموعد بنجاح")
          queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() })
          if (initialPatientId) {
             queryClient.invalidateQueries({ queryKey: getGetPatientAppointmentsQueryKey(Number(initialPatientId)) })
             setLocation(`/patients/${initialPatientId}`)
          } else {
             setLocation("/appointments")
          }
        },
        onError: () => toast.error("حدث خطأ أثناء حفظ الموعد")
      })
    } else {
      updateAppointment.mutate({ id: appointmentId, data: formattedData }, {
        onSuccess: () => {
          toast.success("تم تحديث الموعد بنجاح")
          queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() })
          queryClient.invalidateQueries({ queryKey: getGetAppointmentQueryKey(appointmentId) })
          setLocation("/appointments")
        },
        onError: () => toast.error("حدث خطأ أثناء التحديث")
      })
    }
  }

  if (!isNew && isLoading) return <div>جاري التحميل...</div>

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-10">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" className="rounded-full" onClick={() => window.history.back()}>
          <ArrowRight className="w-4 h-4" />
        </Button>
        <h1 className="text-3xl font-bold text-foreground flex-1">
          {isNew ? "حجز موعد جديد" : "تعديل الموعد"}
        </h1>
      </div>

      <Card className="border-none shadow-sm">
        <CardContent className="p-6 pt-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="patientId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المريض <span className="text-destructive">*</span></FormLabel>
                      <Select 
                        disabled={!!initialPatientId && isNew}
                        onValueChange={(val) => field.onChange(Number(val))} 
                        value={field.value ? String(field.value) : undefined}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر المريض..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {patients?.map(p => (
                            <SelectItem key={p.id} value={String(p.id)}>{p.fullName}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="appointmentDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>التاريخ والوقت <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="treatmentId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>نوع العلاج / الكشف</FormLabel>
                      <Select 
                        onValueChange={(val) => field.onChange(Number(val))} 
                        value={field.value ? String(field.value) : "0"}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="0">كشف عام</SelectItem>
                          {treatments?.map(t => (
                            <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>حالة الموعد</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="scheduled">مجدول</SelectItem>
                          <SelectItem value="completed">مكتمل</SelectItem>
                          <SelectItem value="cancelled">ملغي</SelectItem>
                          <SelectItem value="no_show">لم يحضر</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="cost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>التكلفة التقديرية (جنيه)</FormLabel>
                      <FormControl>
                        <Input type="number" min={0} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ملاحظات إضافية</FormLabel>
                    <FormControl>
                      <Textarea className="resize-none" placeholder="أي ملاحظات حول هذا الموعد..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-4 pt-6 mt-4">
                <Button type="button" variant="outline" onClick={() => window.history.back()}>
                  إلغاء
                </Button>
                <Button type="submit" className="gap-2 px-8" disabled={createAppointment.isPending || updateAppointment.isPending}>
                  <Save className="w-4 h-4" />
                  {isNew ? "حفظ الموعد" : "حفظ التعديلات"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
