
"use client";

import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useAuth } from "@/providers/auth-provider";

type TenantOption = {
  id: string;
  name: string;
};

const STORAGE_KEY = "caterflow_tenant_options";

function subscribeToTenantOptions(callback: () => void) {
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("storage", callback);
  };
}

function getTenantOptionsSnapshot(): string {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getTenantOptionsServerSnapshot(): null {
  return null;
}

function parseTenantOptions(value: string | null): TenantOption[] {
  if (!value) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(value);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (item): item is TenantOption =>
        typeof item === "object" &&
        item !== null &&
        typeof item.id === "string" &&
        typeof item.name === "string",
    );
  } catch {
    return [];
  }
}

export default function SelectTenantPage() {
  const t = useTranslations("TenantSelection");
  const router = useRouter();
  const { reloadSession } = useAuth();

  const storedTenants = useSyncExternalStore(
    subscribeToTenantOptions,
    getTenantOptionsSnapshot,
    getTenantOptionsServerSnapshot,
  );

  const tenants = useMemo(
    () => parseTenantOptions(storedTenants),
    [storedTenants],
  );

  const [tenantId, setTenantId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (storedTenants !== null && tenants.length === 0) {
      router.replace("/login");
    }
  }, [router, storedTenants, tenants.length]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const selectedTenantId = tenantId || tenants[0]?.id;

    if (!selectedTenantId) {
      setError(t("required"));
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/select-tenant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          tenant_id: selectedTenantId,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.message ?? t("selectionError"));
        return;
      }

      window.sessionStorage.removeItem(STORAGE_KEY);

      const authenticated = await reloadSession();

      if (!authenticated) {
        setError(t("sessionError"));
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError(t("unexpectedError"));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (storedTenants === null) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <div
          className="h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary"
          role="status"
          aria-label={t("loading")}
        />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            CaterFlow
          </h1>

          <h2 className="mt-6 text-2xl font-semibold tracking-tight">
            {t("title")}
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            {t("description")}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col space-y-5 rounded-xl border bg-card p-6 shadow-sm"
        >
          <div className="space-y-2">
            <label htmlFor="tenant" className="text-sm font-medium">
              {t("company")}
            </label>

            <select
              id="tenant"
              required
              value={tenantId || tenants[0]?.id || ""}
              onChange={(event) => setTenantId(event.target.value)}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            >
              {tenants.map((tenant) => (
                <option key={tenant.id} value={tenant.id}>
                  {tenant.name}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting || tenants.length === 0}
            className="h-10 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? t("submitting") : t("submit")}
          </button>

          <button
            type="button"
            onClick={() => {
              window.sessionStorage.removeItem(STORAGE_KEY);
              router.replace("/login");
            }}
            className="text-sm text-muted-foreground transition hover:text-foreground"
          >
            {t("backToLogin")}
          </button>
        </form>
      </div>
    </main>
  );
}
