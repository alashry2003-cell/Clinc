import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] bg-background w-full" dir="rtl">
      <Sidebar />
      <main className="flex-1 flex flex-col h-[100dvh] overflow-hidden relative">
        <div className="absolute top-0 right-0 left-0 h-48 bg-primary/5 -z-10" />
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto w-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
