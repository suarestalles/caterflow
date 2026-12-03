
"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Loader2, Pencil, RefreshCw } from "lucide-react";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import { Link } from "@/i18n/navigation";
import {
  ClientFormModal,
  type Client,
} from "@/components/clients/client-form-modal";
import { apiRequest, ApiError } from "@/lib/api/client";

export default function ClientDetailsPage() {
  const t = useTranslations("Clients");
  const locale = useLocale();
  const params = useParams<{ clientId: string }>();
  const clientId = params.clientId;

  const [client, setClient] = useState<Client | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [error, setError] = useState("");

  const fetchClient = useCallback(async () => {
    return apiRequest<Client>(`clients/${clientId}`);
  }, [clientId]);

  const loadClient = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await fetchClient();
      setClient(response);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t("detailsLoadError"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchClient, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialClient() {
      try {
        const response = await fetchClient();

        if (!cancelled) {
          setClient(response);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : t("detailsLoadError"),
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialClient();

    return () => {
      cancelled = true;
    };
  }, [fetchClient, t]);

  function handleClientUpdated(updatedClient: Client) {
    setClient(updatedClient);
    setIsFormOpen(false);
  }

  function formatDate(value: string) {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  }

  const isArchived = Boolean(client?.archived_at);

  return (
    <AppShell>
      <div className="mb-6">
        <Link
          href="/clients"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          {t("backToClients")}
        </Link>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center rounded-xl border bg-card py-16">
          <Loader2 className="mr-2 size-5 animate-spin" />
          <span className="text-sm text-muted-foreground">
            {t("loadingDetails")}
          </span>
        </div>
      ) : error || !client ? (
        <div
          role="alert"
          className="rounded-xl border bg-card p-8 text-center"
        >
          <p className="font-medium">
            {t("detailsLoadError")}
          </p>

          {error && (
            <p className="mt-2 text-sm text-muted-foreground">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              setError("");
              void loadClient();
            }}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition hover:bg-muted"
          >
            <RefreshCw className="size-4" />
            {t("retry")}
          </button>
        </div>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">
                CaterFlow / {t("section")}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight">
                  {client.name}
                </h1>

                <span
                  className={
                    isArchived
                      ? "rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
                      : "rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                  }
                >
                  {isArchived
                    ? t("archivedStatus")
                    : t("activeStatus")}
                </span>
              </div>

              <p className="mt-1 text-sm text-muted-foreground">
                {t("detailsDescription")}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsFormOpen(true)}
              className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              <Pencil className="size-4" />
              {t("edit")}
            </button>
          </div>

          <div className="space-y-5">
            <section className="rounded-xl border bg-card p-6 shadow-sm">
              <h2 className="mb-5 font-semibold">
                {t("basicInformation")}
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <DetailItem
                  label={t("name")}
                  value={client.name}
                />

                <DetailItem
                  label={t("type")}
                  value={
                    client.client_type === "company"
                      ? t("company")
                      : t("individual")
                  }
                />

                <DetailItem
                  label={t("contactPerson")}
                  value={client.contact_person}
                />
              </div>
            </section>

            <section className="rounded-xl border bg-card p-6 shadow-sm">
              <h2 className="mb-5 font-semibold">
                {t("contactInformation")}
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <DetailItem
                  label={t("email")}
                  value={client.email}
                />

                <DetailItem
                  label={t("phone")}
                  value={client.phone}
                />
              </div>
            </section>

            <section className="rounded-xl border bg-card p-6 shadow-sm">
              <h2 className="mb-5 font-semibold">
                {t("addressInformation")}
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <DetailItem
                  label={t("addressLine")}
                  value={client.address_line}
                />

                <DetailItem
                  label={t("addressLine2")}
                  value={client.address_line_2}
                />

                <DetailItem
                  label={t("postalCode")}
                  value={client.postal_code}
                />

                <DetailItem
                  label={t("city")}
                  value={client.city}
                />

                <DetailItem
                  label={t("province")}
                  value={client.province}
                />

                <DetailItem
                  label={t("country")}
                  value={client.country}
                />
              </div>
            </section>

            {client.notes && (
              <section className="rounded-xl border bg-card p-6 shadow-sm">
                <h2 className="mb-3 font-semibold">
                  {t("notes")}
                </h2>

                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {client.notes}
                </p>
              </section>
            )}

            <section className="rounded-xl border bg-card p-6 shadow-sm">
              <h2 className="mb-4 font-semibold">
                {t("recordInformation")}
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <DetailItem
                  label={t("createdAt")}
                  value={formatDate(client.created_at)}
                />

                <DetailItem
                  label={t("updatedAt")}
                  value={formatDate(client.updated_at)}
                />
              </div>
            </section>
          </div>

          {isFormOpen && (
            <ClientFormModal
              client={client}
              onClose={() => setIsFormOpen(false)}
              onSuccess={handleClientUpdated}
            />
          )}
        </>
      )}
    </AppShell>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>

      <p className="mt-1 text-sm font-medium">
        {value || "—"}
      </p>
    </div>
  );
}
