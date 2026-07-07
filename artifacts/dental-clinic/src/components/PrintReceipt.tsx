import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import { formatDate, formatTime, getPaymentMethodLabel } from "@/lib/formatters";

export interface ReceiptData {
  patientName: string;
  treatmentName?: string | null;
  appointmentDate: string;
  notes?: string | null;
  cost?: number | null;
  paymentAmount?: number;
  paymentMethod?: string;
}

interface PrintReceiptProps {
  open: boolean;
  onClose: () => void;
  data: ReceiptData;
}

export function PrintReceipt({ open, onClose, data }: PrintReceiptProps) {
  const handlePrint = () => window.print();

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md print:shadow-none" dir="rtl">
        <DialogHeader>
          <DialogTitle>إيصال الجلسة</DialogTitle>
        </DialogHeader>

        {/* Printable area */}
        <div id="receipt-area" className="border rounded-xl p-5 space-y-4 text-sm font-[var(--font-arabic)]">
          {/* Clinic header */}
          <div className="text-center border-b pb-4">
            <p className="text-lg font-bold">🦷 عيادة الأسنان</p>
            <p className="text-xs text-muted-foreground mt-0.5">د. أحمد محمود — طبيب أسنان</p>
          </div>

          {/* Patient info */}
          <div className="space-y-2">
            <Row label="المريض" value={data.patientName} />
            <Row label="التاريخ" value={formatDate(data.appointmentDate)} />
            <Row label="الوقت" value={formatTime(data.appointmentDate)} />
            {data.treatmentName && <Row label="العلاج" value={data.treatmentName} />}
          </div>

          {/* Financials */}
          {(data.cost || data.paymentAmount) && (
            <div className="border-t pt-3 space-y-2">
              {data.cost != null && (
                <Row label="تكلفة الجلسة" value={`${data.cost} ج.م`} bold />
              )}
              {data.paymentAmount != null && data.paymentAmount > 0 && (
                <>
                  <Row label="المبلغ المدفوع" value={`${data.paymentAmount} ج.م`} bold />
                  {data.paymentMethod && (
                    <Row label="طريقة الدفع" value={getPaymentMethodLabel(data.paymentMethod)} />
                  )}
                </>
              )}
              {data.cost != null && data.paymentAmount != null && data.paymentAmount > 0 && (
                <Row
                  label="المتبقي"
                  value={`${Math.max(0, data.cost - data.paymentAmount)} ج.م`}
                  bold
                  highlight={data.cost > data.paymentAmount}
                />
              )}
            </div>
          )}

          {/* Notes */}
          {data.notes && (
            <div className="border-t pt-3">
              <p className="text-xs font-semibold text-muted-foreground mb-1">ملاحظات الطبيب</p>
              <p className="text-xs leading-relaxed">{data.notes}</p>
            </div>
          )}

          {/* Footer */}
          <div className="border-t pt-3 text-center text-xs text-muted-foreground">
            <p>شكراً لزيارتكم — نتمنى لكم الشفاء التام</p>
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <Button onClick={handlePrint} className="flex-1 gap-2">
            <Printer className="w-4 h-4" />
            طباعة الإيصال
          </Button>
          <Button variant="outline" onClick={onClose} className="flex-1">
            إغلاق
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Row({
  label,
  value,
  bold,
  highlight,
}: {
  label: string;
  value: string;
  bold?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex justify-between items-center gap-2">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className={`text-xs ${bold ? "font-bold" : ""} ${highlight ? "text-red-600" : ""}`}>
        {value}
      </span>
    </div>
  );
}
