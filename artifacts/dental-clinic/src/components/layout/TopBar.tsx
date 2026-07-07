import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";

interface TopBarProps {
  onSearchOpen: () => void;
}

export function TopBar({ onSearchOpen }: TopBarProps) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const timeStr = now.toLocaleTimeString("ar-EG", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const dateStr = now.toLocaleDateString("ar-EG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="flex-shrink-0 h-14 border-b bg-background/80 backdrop-blur-sm px-6 flex items-center justify-between gap-4 z-10">
      {/* Search trigger */}
      <Button
        variant="outline"
        size="sm"
        className="flex items-center gap-2 text-muted-foreground h-9 px-3 rounded-lg w-64 justify-start"
        onClick={onSearchOpen}
      >
        <Search className="w-3.5 h-3.5" />
        <span className="text-sm flex-1 text-right">بحث سريع...</span>
        <kbd className="hidden md:inline-flex h-5 items-center gap-0.5 rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
          Ctrl K
        </kbd>
      </Button>

      {/* Clock */}
      <div className="text-left hidden sm:flex flex-col items-end leading-tight">
        <p className="text-lg font-bold tabular-nums text-foreground">{timeStr}</p>
        <p className="text-xs text-muted-foreground">{dateStr}</p>
      </div>
    </div>
  );
}
