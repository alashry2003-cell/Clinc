import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  Activity, CalendarDays, CreditCard, LayoutDashboard,
  Stethoscope, Users, ClipboardList, Microscope,
} from "lucide-react";
import { motion } from "framer-motion";
import { useListAppointments, getListAppointmentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

function useTodayQueueCounts() {
  const queryClient = useQueryClient();
  const todayStr = new Date().toISOString().slice(0, 10);
  const { data } = useListAppointments(
    { date: todayStr },
    { query: { queryKey: getListAppointmentsQueryKey({ date: todayStr }), staleTime: 5000 } }
  );

  // Keep in sync with the 5-second polling used by Secretary/ExaminationRoom
  useEffect(() => {
    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey({ date: todayStr }) });
    }, 5000);
    return () => clearInterval(interval);
  }, [queryClient, todayStr]);

  const waiting = data?.filter(a => a.status === "waiting").length ?? 0;
  const inExam  = data?.filter(a => a.status === "in_examination").length ?? 0;
  return { waiting, inExam };
}

export function Sidebar() {
  const [location] = useLocation();
  const { waiting, inExam } = useTodayQueueCounts();

  const groups = [
    {
      label: "الرئيسية",
      links: [
        { href: "/",             label: "لوحة التحكم", icon: LayoutDashboard, badge: 0 },
        { href: "/appointments", label: "المواعيد",    icon: CalendarDays,    badge: 0 },
        { href: "/patients",     label: "المرضى",      icon: Users,           badge: 0 },
      ],
    },
    {
      label: "العمليات اليومية",
      links: [
        { href: "/secretary",   label: "السكرتيرة",  icon: ClipboardList, badge: waiting },
        { href: "/examination", label: "غرفة الكشف", icon: Microscope,    badge: inExam  },
      ],
    },
    {
      label: "الإدارة",
      links: [
        { href: "/treatments", label: "العلاجات",   icon: Stethoscope, badge: 0 },
        { href: "/payments",   label: "المدفوعات",  icon: CreditCard,  badge: 0 },
      ],
    },
  ];

  return (
    <aside className="w-64 bg-sidebar text-sidebar-foreground min-h-screen flex flex-col shadow-xl z-10 hidden md:flex">
      {/* Logo */}
      <div className="p-6 pb-2 border-b border-sidebar-border mb-4">
        <div className="flex items-center gap-3">
          <div className="bg-white p-2 rounded-lg text-primary shadow-sm">
            <Activity className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">عيادة الأسنان</h1>
        </div>
      </div>

      {/* Nav groups */}
      <nav className="flex-1 px-4 space-y-5 overflow-y-auto">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-widest px-3 mb-1.5">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.links.map((link) => {
                const isActive =
                  location === link.href ||
                  (link.href !== "/" && location.startsWith(link.href));
                return (
                  <Link key={link.href} href={link.href}>
                    <div
                      className={cn(
                        "flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 cursor-pointer relative",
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
                      <link.icon className="w-4 h-4 relative z-10 flex-shrink-0" />
                      <span className="font-medium relative z-10 text-sm flex-1">{link.label}</span>

                      {/* Live badge */}
                      {link.badge > 0 && (
                        <motion.span
                          key={link.badge}
                          initial={{ scale: 0.6, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className={cn(
                            "relative z-10 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center",
                            isActive
                              ? "bg-white text-sidebar-accent"
                              : link.href === "/secretary"
                                ? "bg-amber-400 text-amber-900"
                                : "bg-teal-400 text-teal-900"
                          )}
                        >
                          {link.badge}
                        </motion.span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Doctor footer */}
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
