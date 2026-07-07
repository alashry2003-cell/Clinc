import { useListAppointments } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Calendar, Plus, Clock, User, Stethoscope } from "lucide-react";
import { Link } from "wouter";
import { formatDate, formatTime, getStatusBadgeColor, getStatusLabel } from "@/lib/formatters";
import { motion } from "framer-motion";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Appointments() {
  const [filterStatus, setFilterStatus] = useState<string>("all");
  
  const queryParams = filterStatus !== "all" ? { status: filterStatus } : {};
  const { data: appointments, isLoading } = useListAppointments(queryParams);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">المواعيد</h1>
          <p className="text-muted-foreground mt-1">إدارة جدول المواعيد والحجوزات</p>
        </div>
        <Link href="/appointments/new">
          <Button className="gap-2 rounded-full shadow-md">
            <Plus className="w-4 h-4" />
            حجز موعد جديد
          </Button>
        </Link>
      </div>

      <div className="flex gap-4 items-center bg-white p-2 rounded-xl shadow-sm border w-fit">
        <span className="text-sm text-muted-foreground px-2">تصفية:</span>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[180px] border-none shadow-none focus:ring-0 bg-slate-50">
            <SelectValue placeholder="حالة الموعد" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">الكل</SelectItem>
            <SelectItem value="scheduled">مجدول</SelectItem>
            <SelectItem value="completed">مكتمل</SelectItem>
            <SelectItem value="cancelled">ملغي</SelectItem>
            <SelectItem value="no_show">لم يحضر</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {isLoading ? (
          [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)
        ) : appointments?.length === 0 ? (
          <div className="py-20 text-center bg-white rounded-xl border border-dashed">
            <Calendar className="w-12 h-12 mx-auto text-slate-300 mb-4" />
            <h3 className="text-lg font-medium">لا توجد مواعيد</h3>
            <p className="text-muted-foreground">لم يتم العثور على مواعيد مطابقة للبحث.</p>
          </div>
        ) : (
          appointments?.map((apt, i) => (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              key={apt.id}
            >
              <Card className="border-none shadow-sm hover:shadow-md transition-shadow overflow-hidden group">
                <div className="flex flex-col sm:flex-row">
                  {/* Date & Time Block */}
                  <div className="bg-primary/5 p-6 flex flex-col justify-center items-center sm:w-48 border-b sm:border-b-0 sm:border-l border-primary/10">
                    <div className="text-sm font-medium text-primary mb-1">
                      {formatDate(apt.appointmentDate)}
                    </div>
                    <div className="text-3xl font-bold text-foreground">
                      {formatTime(apt.appointmentDate)}
                    </div>
                    <div className={`mt-3 px-3 py-1 rounded-full text-xs font-medium border ${getStatusBadgeColor(apt.status)}`}>
                      {getStatusLabel(apt.status)}
                    </div>
                  </div>
                  
                  {/* Details Block */}
                  <div className="p-6 flex-1 flex flex-col justify-center">
                    <div className="flex justify-between items-start">
                      <div>
                        <Link href={`/patients/${apt.patientId}`} className="text-xl font-bold hover:text-primary transition-colors flex items-center gap-2">
                          <User className="w-5 h-5 text-muted-foreground" />
                          {apt.patientName}
                        </Link>
                        <div className="flex items-center gap-2 text-muted-foreground mt-2">
                          <Stethoscope className="w-4 h-4" />
                          <span>{apt.treatmentName || "كشف عام"}</span>
                        </div>
                      </div>
                      
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link href={`/appointments/${apt.id}/edit`}>
                          <Button variant="outline" size="sm">تعديل</Button>
                        </Link>
                      </div>
                    </div>
                    
                    {apt.notes && (
                      <div className="mt-4 text-sm bg-slate-50 p-3 rounded-lg text-slate-600">
                        {apt.notes}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
