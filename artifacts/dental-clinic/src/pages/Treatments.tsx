import { useListTreatments, useDeleteTreatment } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Clock, DollarSign, Edit, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { formatCurrency } from "@/lib/formatters";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { getListTreatmentsQueryKey } from "@workspace/api-client-react";
import { motion } from "framer-motion";

export default function Treatments() {
  const { data: treatments, isLoading } = useListTreatments();
  const deleteTreatment = useDeleteTreatment();
  const queryClient = useQueryClient();

  const handleDelete = (id: number) => {
    deleteTreatment.mutate(
      { id },
      {
        onSuccess: () => {
          toast.success("تم الحذف بنجاح");
          queryClient.invalidateQueries({ queryKey: getListTreatmentsQueryKey() });
        },
        onError: () => {
          toast.error("حدث خطأ أثناء الحذف");
        }
      }
    );
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">قائمة العلاجات</h1>
          <p className="text-muted-foreground mt-1">إدارة الإجراءات الطبية والأسعار</p>
        </div>
        <Link href="/treatments/new">
          <Button className="gap-2 rounded-full shadow-md">
            <Plus className="w-4 h-4" />
            إضافة علاج جديد
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          [1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-48 rounded-xl" />)
        ) : treatments?.length === 0 ? (
          <div className="col-span-full py-20 text-center bg-white rounded-xl border border-dashed">
            <h3 className="text-lg font-medium mb-2">لا توجد علاجات مسجلة</h3>
            <Link href="/treatments/new"><Button variant="outline">أضف العلاج الأول</Button></Link>
          </div>
        ) : (
          treatments?.map((treatment, i) => (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              key={treatment.id}
            >
              <Card className="border-none shadow-sm hover:shadow-md transition-all h-full flex flex-col relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-1 h-full bg-primary/20 group-hover:bg-primary transition-colors" />
                <CardContent className="p-6 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-xl font-bold text-foreground">{treatment.name}</h3>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link href={`/treatments/${treatment.id}/edit`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-blue-600">
                          <Edit className="w-4 h-4" />
                        </Button>
                      </Link>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-destructive">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>حذف العلاج</AlertDialogTitle>
                            <AlertDialogDescription>
                              هل أنت متأكد من حذف هذا العلاج من القائمة؟
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>إلغاء</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => handleDelete(treatment.id)}
                              className="bg-destructive text-destructive-foreground"
                            >
                              حذف
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                  
                  <p className="text-sm text-muted-foreground mb-6 flex-1 line-clamp-2">
                    {treatment.description || "لا يوجد وصف."}
                  </p>
                  
                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-2 text-primary font-bold">
                      <DollarSign className="w-4 h-4" />
                      {formatCurrency(treatment.cost)}
                    </div>
                    {treatment.durationMinutes && (
                      <div className="flex items-center gap-1.5 text-sm text-slate-500 bg-slate-50 px-2 py-1 rounded-md">
                        <Clock className="w-3.5 h-3.5" />
                        {treatment.durationMinutes} دقيقة
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
