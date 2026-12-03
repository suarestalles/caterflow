
"use client";

import { useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  FileChartColumnIncreasing,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  ShieldCheck,
  Users,
  Utensils,
  Wallet,
  WalletCards,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const navigation = [
  { label: "dashboard", href: "/" as const, icon: LayoutDashboard },
  { label: "events", href: "/events" as const, icon: CalendarDays },
  { label: "quotes", href: "/quotes" as const, icon: ClipboardList },
  { label: "clients", href: "/clients" as const, icon: Users },
  { label: "employees", href: "/employees" as const, icon: BriefcaseBusiness },
  { label: "users", href: "/users" as const, icon: Users },
  { label: "roles", href: "/roles" as const, icon: ShieldCheck },
  { label: "products", href: "/products" as const, icon: Package },
  { label: "menus", href: "/menus" as const, icon: Utensils },
];

const financeNavigation = [
  {
    label: "receivables",
    href: "/finances/receivables" as const,
    icon: Receipt,
  },
  {
    label: "payables",
    href: "/finances/payables" as const,
    icon: Wallet,
  },
  {
    label: "staffPayments",
    href: "/finances/staff-payments" as const,
    icon: WalletCards,
  },
  {
    label: "reports",
    href: "/finances/reports" as const,
    icon: FileChartColumnIncreasing,
  },
];

type SidebarProps = {
  onNavigate?: () => void;
};

export function Sidebar({ onNavigate }: SidebarProps) {
  const t = useTranslations("Navigation");
  const pathname = usePathname();

  const isFinanceActive = pathname.startsWith("/finances");

  const [financeOpen, setFinanceOpen] = useState(pathname.startsWith("/finances"));

  return (
    <aside className="flex h-full w-64 flex-col border-r border-border bg-white">
      <div className="flex h-20 items-center gap-3 border-b border-border px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Utensils size={22} />
        </div>
        <span className="text-xl font-bold tracking-tight">CaterFlow</span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-6">
        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t("workspace")}
        </p>

        {navigation.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon size={19} />
              {t(item.label)}
            </Link>
          );
        })}

        <div>
          <button
            type="button"
            onClick={() => {
              if (isFinanceActive) {
                setFinanceOpen((previous) => !previous);
              } else {
                setFinanceOpen(true);
              }
            }}
            aria-expanded={financeOpen}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isFinanceActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <span className="flex items-center gap-3">
              <Wallet size={19} />
              {t("finances")}
            </span>

            <ChevronDown
              size={17}
              className={`transition-transform duration-200 ${
                financeOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {financeOpen && (
            <div className="ml-5 mt-1 space-y-1 border-l border-border pl-3">
              {financeNavigation.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground font-medium"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <Icon size={17} />
                    {t(item.label)}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      <div className="border-t border-border p-4">
        <Link
          href="/settings"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Settings size={19} />
          {t("settings")}
        </Link>
      </div>
    </aside>
  );
}
