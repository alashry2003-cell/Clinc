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
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useCreatePatient, useGetPatient, useUpdatePatient, getGetPatientQueryKey, getListPatientsQueryKey } from "@workspace/api-client-react"
import { useParams, useLocation } from "wouter"
import { toast } from "sonner"
import { useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowRight, Save } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"

const patientSchema = z.object({
  fullName: z.string().min(2, "الاسم يجب أن يكون حرفين على الأقل"),
  phone: z.string().min(8, "رقم الهاتف غير صحيح"),
  email: z.string().email("بريد إلكتروني غير صحيح").optional().or(z.literal("")),
  dateOfBirth: z.string().optional().or(z.literal("")),
  gender: z.string().optional(),
  address: z.string().optional().or(z.literal("")),
  medicalHistory: z.string().optional().or(z.literal("")),
  allergies: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
})

type PatientFormValues = z.infer<typeof patientSchema>

export default function PatientForm() {
  const params = useParams()
  const isNew = !params.id || params.id === "new"
  const patientId = isNew ? 0 : Number(params.id)
  const [, setLocation] = useLocation()
  const queryClient = useQueryClient()

  const { data: patient, isLoading } = useGetPatient(patientId, {
    query: { enabled: !isNew, queryKey: getGetPatientQueryKey(patientId) }
  })

  const createPatient = useCreatePatient()
  const updatePatient = useUpdatePatient()

  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      email: "",
      dateOfBirth: "",
      gender: "male",
      address: "",
      medicalHistory: "",
      allergies: "",
      notes: "",
    },
  })

  useEffect(() => {
    if (patient && !isNew) {
      form.reset({
        fullName: patient.fullName,
        phone: patient.phone,
        email: patient.email || "",
        dateOfBirth: patient.dateOfBirth ? patient.dateOfBirth.split('T')[0] : "",
        gender: patient.gender || "male",
        address: patient.address || "",
        medicalHistory: patient.medicalHistory || "",
        allergies: patient.allergies || "",
        notes: patient.notes || "",
      })
    }
  }, [patient, isNew, form])

  const onSubmit = (data: PatientFormValues) => {
    // Format date string if present
    const formattedData = {
      ...data,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth).toISOString() : undefined
    }

    if (isNew) {
      createPatient.mutate({ data: formattedData }, {
        onSuccess: (res) => {
          toast.success("تم إضافة المريض بنجاح")
          queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey() })
          setLocation(`/patients/${res.id}`)
        },
        onError: () => toast.error("حدث خطأ أثناء الحفظ")
      })
    } else {
      updatePatient.mutate({ id: patientId, data: formattedData }, {
        onSuccess: () => {
          toast.success("تم التحديث بنجاح")
          queryClient.invalidateQueries({ queryKey: getGetPatientQueryKey(patientId) })
          queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey() })
          setLocation(`/patients/${patientId}`)
        },
        onError: () => toast.error("حدث خطأ أثناء التحديث")
      })
    }
  }

  if (!isNew && isLoading) return <div>جاري التحميل...</div>

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" className="rounded-full" onClick={() => window.history.back()}>
          <ArrowRight className="w-4 h-4" />
        </Button>
        <h1 className="text-3xl font-bold text-foreground flex-1">
          {isNew ? "إضافة مريض جديد" : "تعديل بيانات المريض"}
        </h1>
      </div>

      <Card className="border-none shadow-sm">
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-6">
                  <h3 className="font-semibold text-lg border-b pb-2">البيانات الأساسية</h3>
                  
                  <FormField
                    control={form.control}
                    name="fullName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>الاسم الكامل <span className="text-destructive">*</span></FormLabel>
                        <FormControl>
                          <Input placeholder="اسم المريض ثلاثي" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>رقم الهاتف <span className="text-destructive">*</span></FormLabel>
                        <FormControl>
                          <Input dir="ltr" className="text-right" placeholder="01XXXXXXXXX" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="dateOfBirth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>تاريخ الميلاد</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>الجنس</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="اختر..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="male">ذكر</SelectItem>
                              <SelectItem value="female">أنثى</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>العنوان</FormLabel>
                        <FormControl>
                          <Input placeholder="المدينة، المنطقة، الشارع" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-6">
                  <h3 className="font-semibold text-lg border-b pb-2">البيانات الطبية</h3>

                  <FormField
                    control={form.control}
                    name="medicalHistory"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>التاريخ الطبي (أمراض مزمنة، عمليات، إلخ)</FormLabel>
                        <FormControl>
                          <Textarea className="resize-none h-24" placeholder="اكتب هنا..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="allergies"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>الحساسية (أدوية، مواد، إلخ)</FormLabel>
                        <FormControl>
                          <Textarea className="resize-none h-20 bg-red-50/30" placeholder="اذكر أنواع الحساسية إن وجدت..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>ملاحظات إضافية</FormLabel>
                        <FormControl>
                          <Textarea className="resize-none h-20" placeholder="أي ملاحظات أخرى..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-4 pt-6 border-t mt-8">
                <Button type="button" variant="outline" onClick={() => window.history.back()}>
                  إلغاء
                </Button>
                <Button type="submit" className="gap-2 px-8" disabled={createPatient.isPending || updatePatient.isPending}>
                  <Save className="w-4 h-4" />
                  {isNew ? "حفظ وإضافة المريض" : "حفظ التعديلات"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
