import { useEffect, useState, useCallback } from "react";
import { useLocation } from "wouter";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command";
import { useListPatients } from "@workspace/api-client-react";
import {
  User,
  CalendarDays,
  Plus,
  CreditCard,
  Stethoscope,
  LayoutDashboard,
  ClipboardList,
  Microscope,
} from "lucide-react";

interface CommandSearchProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function CommandSearch({ open, onOpenChange }: CommandSearchProps) {
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState("");

  const { data: patients } = useListPatients();

  const go = useCallback(
    (path: string) => {
      setLocation(path);
      onOpenChange(false);
      setQuery("");
    },
    [setLocation, onOpenChange]
  );

  const filtered = (patients ?? []).filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.fullName.toLowerCase().includes(q) ||
      (p.phone ?? "").includes(q)
    );
  });

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="ابحث عن مريض، أو انتقل إلى صفحة..."
        value={query}
        onValueChange={setQuery}
        className="text-right"
      />
      <CommandList>
        <CommandEmpty>لا توجد نتائج.</CommandEmpty>

        {/* Quick nav */}
        {!query && (
          <CommandGroup heading="التنقل السريع">
            {[
              { label: "لوحة التحكم", icon: LayoutDashboard, path: "/" },
              { label: "المواعيد", icon: CalendarDays, path: "/appointments" },
              { label: "المرضى", icon: User, path: "/patients" },
              { label: "السكرتيرة", icon: ClipboardList, path: "/secretary" },
              { label: "غرفة الكشف", icon: Microscope, path: "/examination" },
              { label: "العلاجات", icon: Stethoscope, path: "/treatments" },
              { label: "المدفوعات", icon: CreditCard, path: "/payments" },
            ].map((item) => (
              <CommandItem key={item.path} onSelect={() => go(item.path)} className="gap-3">
                <item.icon className="w-4 h-4 text-muted-foreground" />
                <span>{item.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {!query && <CommandSeparator />}

        {/* Quick add */}
        {!query && (
          <CommandGroup heading="إضافة سريعة">
            <CommandItem onSelect={() => go("/appointments/new")} className="gap-3">
              <Plus className="w-4 h-4 text-primary" />
              <span>حجز موعد جديد</span>
            </CommandItem>
            <CommandItem onSelect={() => go("/patients/new")} className="gap-3">
              <Plus className="w-4 h-4 text-primary" />
              <span>إضافة مريض جديد</span>
            </CommandItem>
          </CommandGroup>
        )}

        {/* Patients */}
        {filtered.length > 0 && (
          <CommandGroup heading="المرضى">
            {filtered.slice(0, 8).map((patient) => (
              <CommandItem
                key={patient.id}
                onSelect={() => go(`/patients/${patient.id}`)}
                className="gap-3"
              >
                <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {patient.fullName.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{patient.fullName}</p>
                  <p className="text-xs text-muted-foreground">{patient.phone}</p>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>

      <div className="border-t px-3 py-2 text-xs text-muted-foreground flex items-center gap-3">
        <span><kbd className="bg-muted px-1.5 py-0.5 rounded text-[10px]">↑↓</kbd> للتنقل</span>
        <span><kbd className="bg-muted px-1.5 py-0.5 rounded text-[10px]">Enter</kbd> للفتح</span>
        <span><kbd className="bg-muted px-1.5 py-0.5 rounded text-[10px]">Esc</kbd> للإغلاق</span>
      </div>
    </CommandDialog>
  );
}
