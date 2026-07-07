import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex w-full items-center justify-center p-8">
      <Card className="w-full max-w-md border-none shadow-sm mt-10">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2 text-destructive items-center">
            <AlertCircle className="h-8 w-8" />
            <h1 className="text-2xl font-bold">خطأ 404</h1>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            الصفحة التي تبحث عنها غير موجودة أو تم نقلها.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
