
"use client";

import { useState, type ReactNode } from "react";
import { Header } from "./header";
import { Sidebar } from "./sidebar";
import { AuthGuard } from "@/components/auth/auth-guard";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const [sidebarVisible, setSidebarVisible] = useState(true);

  return (
    <AuthGuard>
      <div className="flex h-screen overflow-hidden bg-background">
        <aside
          inert={!sidebarVisible}
          aria-hidden={!sidebarVisible}
          className={`fixed inset-y-0 left-0 z-40 h-screen overflow-hidden transition-[width,opacity,transform] duration-300 ease-in-out motion-reduce:transition-none ${
            sidebarVisible
              ? "w-64 translate-x-0 opacity-100"
              : "pointer-events-none w-0 -translate-x-4 opacity-0"
          }`}
        >
          <Sidebar
            onNavigate={() => {
              if (window.innerWidth < 768) {
                setSidebarVisible(false);
              }
            }}
          />
        </aside>

        <div
          className={`flex h-full min-w-0 flex-1 flex-col transition-[margin] duration-300 ease-in-out motion-reduce:transition-none ${
            sidebarVisible ? "ml-64" : "ml-0"
          }`}
        >
          <Header
            onToggleSidebar={() => setSidebarVisible((visible) => !visible)}
          />

          <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-5 sm:p-8">
            <div className="mx-auto max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
