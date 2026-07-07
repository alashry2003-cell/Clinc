import { useListPayments } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, ArrowDownLeft, CreditCard, Banknote, Building } from "lucide-react";
import { Link } from "wouter";
import { formatCurrency, formatDate, getPaymentMethodLabel } from "@/lib/formatters";

export default function Payments() {
  const { data: payments, isLoading } = useListPayments();

  const getMethodIcon = (method: string) => {
    switch(method) {
      case 'cash': return <Banknote className="w-4 h-4 text-emerald-600" />;
      case 'card': return <CreditCard className="w-4 h-4 text-blue-600" />;
      case 'transfer': return <Building className="w-4 h-4 text-violet-600" />;
      default: return <Banknote className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">المدفوعات</h1>
          <p className="text-muted-foreground mt-1">سجل المعاملات المالية والإيصالات</p>
        </div>
        <Link href="/payments/new">
          <Button className="gap-2 rounded-full shadow-md">
            <Plus className="w-4 h-4" />
            تسجيل دفعة جديدة
          </Button>
        </Link>
      </div>

      <Card className="border-none shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="text-right">رقم الإيصال</TableHead>
                <TableHead className="text-right">التاريخ</TableHead>
                <TableHead className="text-right">المريض</TableHead>
                <TableHead className="text-right">المبلغ</TableHead>
                <TableHead className="text-right">طريقة الدفع</TableHead>
                <TableHead className="text-right">ملاحظات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [1, 2, 3, 4, 5].map((i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-32" /></TableCell>
                  </TableRow>
                ))
              ) : payments?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    لا توجد مدفوعات مسجلة
                  </TableCell>
                </TableRow>
              ) : (
                payments?.map((payment) => (
                  <TableRow key={payment.id} className="hover:bg-slate-50/50">
                    <TableCell className="font-medium text-slate-500">#{payment.id}</TableCell>
                    <TableCell>{formatDate(payment.paidAt)}</TableCell>
                    <TableCell>
                      <Link href={`/patients/${payment.patientId}`} className="font-medium hover:text-primary">
                        {payment.patientName}
                      </Link>
                    </TableCell>
                    <TableCell className="font-bold text-foreground">
                      {formatCurrency(payment.amount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getMethodIcon(payment.method)}
                        <span>{getPaymentMethodLabel(payment.method)}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate">
                      {payment.notes || "-"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
