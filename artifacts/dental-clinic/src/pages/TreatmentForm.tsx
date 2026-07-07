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
import { useCreateTreatment, useListTreatments, getListTreatmentsQueryKey } from "@workspace/api-client-react"
import { useLocation } from "wouter"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowRight, Save } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"

const treatmentSchema = z.object({
  name: z.string().min(2, "اسم العلاج مطلوب"),
  description: z.string().optional(),
  cost: z.coerce.number().min(0, "التكلفة يجب أن تكون رقم إيجابي"),
  durationMinutes: z.coerce.number().optional().or(z.literal(0)),
})

type TreatmentFormValues = z.infer<typeof treatmentSchema>

export default function TreatmentForm() {
  const [, setLocation] = useLocation()
  const queryClient = useQueryClient()
  const createTreatment = useCreateTreatment()

  const form = useForm<TreatmentFormValues>({
    resolver: zodResolver(treatmentSchema),
    defaultValues: {
      name: "",
      description: "",
      cost: 0,
      durationMinutes: 30,
    },
  })

  const onSubmit = (data: TreatmentFormValues) => {
    createTreatment.mutate({ data }, {
      onSuccess: () => {
        toast.success("تم إضافة العلاج بنجاح")
        queryClient.invalidateQueries({ queryKey: getListTreatmentsQueryKey() })
        setLocation("/treatments")
      },
      onError: () => toast.error("حدث خطأ أثناء حفظ العلاج")
    })
  }

  return (
    <div className="max-w-xl mx-auto space-y-6 pb-10">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" className="rounded-full" onClick={() => window.history.back()}>
          <ArrowRight className="w-4 h-4" />
        </Button>
        <h1 className="text-3xl font-bold text-foreground flex-1">
          إضافة علاج جديد
        </h1>
      </div>

      <Card className="border-none shadow-sm">
        <CardContent className="p-6 pt-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>اسم الإجراء الطبي <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <Input placeholder="مثال: تنظيف جير، خلع ضرس العقل..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="cost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>التكلفة الافتراضية (جنيه) <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input type="number" min={0} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="durationMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المدة المتوقعة (دقائق)</FormLabel>
                      <FormControl>
                        <Input type="number" min={0} step={5} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>وصف أو تفاصيل</FormLabel>
                    <FormControl>
                      <Textarea className="resize-none" placeholder="معلومات إضافية للمريض..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-4 pt-6 mt-4 border-t">
                <Button type="button" variant="outline" onClick={() => window.history.back()}>
                  إلغاء
                </Button>
                <Button type="submit" className="gap-2 px-8" disabled={createTreatment.isPending}>
                  <Save className="w-4 h-4" />
                  حفظ الإجراء الطبي
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
