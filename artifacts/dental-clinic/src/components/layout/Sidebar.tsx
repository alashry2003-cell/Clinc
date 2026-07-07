import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Activity, CalendarDays, CreditCard, LayoutDashboard, Stethoscope, Users } from "lucide-react";
import { motion } from "framer-motion";

export function Sidebar() {
  const [location] = useLocation();

  const links = [
    { href: "/", label: "لوحة القيادة", icon: LayoutDashboard },
    { href: "/appointments", label: "المواعيد", icon: CalendarDays },
    { href: "/patients", label: "المرضى", icon: Users },
    { href: "/treatments", label: "العلاجات", icon: Stethoscope },
    { href: "/payments", label: "المدفوعات", icon: CreditCard },
  ];

  return (
    <aside className="w-64 bg-sidebar text-sidebar-foreground min-h-screen flex flex-col shadow-xl z-10 hidden md:flex">
      <div className="p-6 pb-2 border-b border-sidebar-border mb-4">
        <div className="flex items-center gap-3">
          <div className="bg-white p-2 rounded-lg text-primary shadow-sm">
            <Activity className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">عيادة الأسنان</h1>
        </div>
      </div>
      
      <nav className="flex-1 px-4 space-y-2">
        {links.map((link) => {
          const isActive = location === link.href || (link.href !== '/' && location.startsWith(link.href));
          return (
            <Link key={link.href} href={link.href}>
              <div
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group cursor-pointer relative",
                  isActive
                    ? "text-white bg-sidebar-accent shadow-md"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-white"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute inset-0 bg-sidebar-accent rounded-xl"
                    initial={false}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <link.icon className="w-5 h-5 relative z-10" />
                <span className="font-medium relative z-10">{link.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>
      
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3 p-2">
          <div className="w-10 h-10 rounded-full bg-primary/30 flex items-center justify-center text-primary-foreground font-bold">
            د
          </div>
          <div>
            <p className="text-sm font-medium">د. أحمد محمود</p>
            <p className="text-xs text-sidebar-foreground/60">طبيب أسنان</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
