
"use client";

import { Bell, LogOut, Menu, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useState } from "react";
import { useAuth } from "@/providers/auth-provider";

const languages = [
  { code: "es", label: "ES" },
  { code: "pt", label: "PT" },
  { code: "en", label: "EN" },
] as const;

type HeaderProps = {
  onToggleSidebar: () => void;
};

export function Header({ onToggleSidebar }: HeaderProps) {
  const t = useTranslations("Header");
  const locale = useLocale();
  const pathname = usePathname();

  const { logout, session, switchTenant } = useAuth();
  const router = useRouter();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isSwitchingTenant, setIsSwitchingTenant] = useState(false);
  const [tenantSwitchError, setTenantSwitchError] = useState("");

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await logout();
      router.replace("/login");
    } finally {
      setIsLoggingOut(false);
    }
  }

  async function handleTenantChange(tenantId: string) {
    if (!tenantId || tenantId === session?.tenant?.id) return;

    setTenantSwitchError("");
    setIsSwitchingTenant(true);

    try {
      await switchTenant(tenantId);
      router.refresh();
    } catch (error) {
      setTenantSwitchError(
        error instanceof Error
          ? error.message
          : t("tenantSwitchError"),
      );
    } finally {
      setIsSwitchingTenant(false);
    }
  }

  function handleLocaleChange(newLocale: string) {
    router.replace(pathname, {
      locale: newLocale as "es" | "pt" | "en",
    });
  }

  return (
    <header className="flex min-h-20 items-center justify-between gap-4 border-b border-border bg-white px-4 sm:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Mostrar ou ocultar menu"
          className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Menu size={21} />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-foreground">
            {t("title")}
          </h1>
          <p className="hidden text-sm text-muted-foreground sm:block">
            {t("description")}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3 sm:gap-5">
        {(session?.available_tenants?.length ?? 0) > 1 && (
          <select
            aria-label={t("switchTenant")}
            value={session?.tenant?.id ?? ""}
            disabled={isSwitchingTenant}
            onChange={(event) => {
              void handleTenantChange(event.target.value);
            }}
            className="h-9 max-w-40 rounded-lg border border-border bg-white px-2 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-primary disabled:opacity-60 sm:max-w-52"
          >
            {session?.available_tenants?.map((tenant) => (
              <option key={tenant.id} value={tenant.id}>
                {tenant.name}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="Idioma"
          value={locale}
          onChange={(event) => handleLocaleChange(event.target.value)}
          className="h-9 rounded-lg border border-border bg-white px-2 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-primary"
        >
          {languages.map((language) => (
            <option key={language.code} value={language.code}>
              {language.label}
            </option>
          ))}
        </select>

        {tenantSwitchError && (
          <span
            role="alert"
            className="hidden max-w-48 truncate text-xs text-destructive lg:block"
            title={tenantSwitchError}
          >
            {tenantSwitchError}
          </span>
        )}

        <button
          type="button"
          aria-label={t("search")}
          className="hidden text-muted-foreground transition-colors hover:text-foreground sm:block"
        >
          <Search size={20} />
        </button>

        <button
          type="button"
          aria-label={t("notifications")}
          className="relative text-muted-foreground transition-colors hover:text-foreground"
        >
          <Bell size={20} />
          <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-amber-500" />
        </button>

        <div className="flex items-center gap-3 border-l border-border pl-3 sm:pl-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {session?.user.full_name
              ?.split(' ')
              .map((name) => name[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium">{session?.user.full_name}</p>
            <p className="text-xs text-muted-foreground">
              {session?.tenant?.name}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={isLoggingOut}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          title={t("logout")}
        >
          <LogOut className="size-4" />
          <span className="hidden sm:inline">
            {isLoggingOut ? t("loggingOut") : t("logout")}
          </span>
        </button>
      </div>
    </header>
  );
}
