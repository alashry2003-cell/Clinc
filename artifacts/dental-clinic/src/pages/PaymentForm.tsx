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
import { useCreatePayment, useListPatients, getListPaymentsQueryKey } from "@workspace/api-client-react"
import { useLocation } from "wouter"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowRight, Save } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"

const paymentSchema = z.object({
  patientId: z.coerce.number().min(1, "اختر المريض"),
  amount: z.coerce.number().min(1, "أدخل مبلغ الدفع"),
  method: z.enum(["cash", "card", "transfer"]),
  notes: z.string().optional(),
})

type PaymentFormValues = z.infer<typeof paymentSchema>

export default function PaymentForm() {
  const [, setLocation] = useLocation()
  const queryClient = useQueryClient()
  const { data: patients } = useListPatients()
  const createPayment = useCreatePayment()

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      patientId: 0,
      amount: 0,
      method: "cash",
      notes: "",
    },
  })

  const onSubmit = (data: PaymentFormValues) => {
    createPayment.mutate({ data: {
      patientId: data.patientId,
      amount: data.amount,
      method: data.method as "cash" | "card" | "transfer",
      notes: data.notes
    } }, {
      onSuccess: () => {
        toast.success("تم تسجيل الدفعة بنجاح")
        queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey() })
        setLocation("/payments")
      },
      onError: () => toast.error("حدث خطأ أثناء الحفظ")
    })
  }

  return (
    <div className="max-w-xl mx-auto space-y-6 pb-10">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" className="rounded-full" onClick={() => window.history.back()}>
          <ArrowRight className="w-4 h-4" />
        </Button>
        <h1 className="text-3xl font-bold text-foreground flex-1">
          تسجيل دفعة نقدية
        </h1>
      </div>

      <Card className="border-none shadow-sm">
        <CardContent className="p-6 pt-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <FormField
                control={form.control}
                name="patientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>الدافع (المريض) <span className="text-destructive">*</span></FormLabel>
                    <Select 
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

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المبلغ المستلم (جنيه) <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input type="number" min={1} {...field} className="text-xl font-bold text-primary" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="method"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>طريقة الدفع</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="cash">نقداً</SelectItem>
                          <SelectItem value="card">بطاقة بنكية</SelectItem>
                          <SelectItem value="transfer">تحويل بنكي</SelectItem>
                        </SelectContent>
                      </Select>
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
                    <FormLabel>ملاحظات للإيصال (اختياري)</FormLabel>
                    <FormControl>
                      <Textarea className="resize-none" placeholder="دفعة من حساب كذا..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-4 pt-6 mt-4 border-t">
                <Button type="button" variant="outline" onClick={() => window.history.back()}>
                  إلغاء
                </Button>
                <Button type="submit" className="gap-2 px-8 bg-emerald-600 hover:bg-emerald-700" disabled={createPayment.isPending}>
                  <Save className="w-4 h-4" />
                  تسجيل المعاملة
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
