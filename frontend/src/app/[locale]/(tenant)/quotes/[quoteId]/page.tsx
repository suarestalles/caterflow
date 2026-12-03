
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  FileText,
  Loader2,
  UserRound,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import { apiRequest, ApiError } from "@/lib/api/client";
import { Link } from "@/i18n/navigation";

type QuoteStatus =
  | "draft"
  | "sent"
  | "accepted"
  | "rejected"
  | "expired"
  | "cancelled";

type Quote = {
  id: string;
  client_id: string;
  event_id: string | null;
  quote_number: string;
  title: string;
  description: string | null;
  status: QuoteStatus;
  valid_until: string | null;
  subtotal: string | number;
  discount_amount: string | number;
  tax_amount: string | number;
  total_amount: string | number;
  notes: string | null;
  terms: string | null;
  created_at: string | null;
  updated_at: string | null;
  items: Array<{
    id: string;
    name: string;
    description: string | null;
    unit: string | null;
    quantity: string | number;
    unit_price: string | number;
    total_price: string | number;
    position: number;
  }>;
};

type Client = {
  id: string;
  name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
};

type Event = {
  id: string;
  name: string;
  starts_at: string;
  status: string;
};

const STATUS_STYLES: Record<QuoteStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-blue-500/10 text-blue-700",
  accepted: "bg-green-500/10 text-green-700",
  rejected: "bg-destructive/10 text-destructive",
  expired: "bg-amber-500/10 text-amber-700",
  cancelled: "bg-muted text-muted-foreground",
};

async function optionalRequest<T>(path: string): Promise<T | null> {
  try {
    return await apiRequest<T>(path);
  } catch {
    return null;
  }
}

export default function QuoteDetailsPage() {
  const params = useParams<{ quoteId: string }>();
  const quoteId = params.quoteId;

  const t = useTranslations("Quotes");
  const locale = useLocale();

  const [quote, setQuote] = useState<Quote | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [event, setEvent] = useState<Event | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDetails = useCallback(async () => {
    const quoteData = await apiRequest<Quote>(`quotes/${quoteId}`);

    const [clientData, eventData] = await Promise.all([
      optionalRequest<Client>(`clients/${quoteData.client_id}`),
      quoteData.event_id
        ? optionalRequest<Event>(`events/${quoteData.event_id}`)
        : Promise.resolve(null),
    ]);

    return {
      quote: quoteData,
      client: clientData,
      event: eventData,
    };
  }, [quoteId]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialDetails() {
      try {
        const data = await fetchDetails();

        if (!cancelled) {
          setQuote(data.quote);
          setClient(data.client);
          setEvent(data.event);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : t("loadError"),
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialDetails();

    return () => {
      cancelled = true;
    };
  }, [fetchDetails, t]);

  function formatMoney(value: string | number) {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "EUR",
    }).format(Number(value));
  }

  function formatDate(value: string | null) {
    if (!value) return "—";

    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeZone: "Europe/Madrid",
    }).format(new Date(`${value}T12:00:00`));
  }

  function formatDateTime(value: string) {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Europe/Madrid",
    }).format(new Date(value));
  }

  return (
    <AppShell>
      <div className="mb-6">
        <Link
          href="/quotes"
          className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          {t("backToQuotes")}
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">
              CaterFlow / {t("section")}
            </p>

            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              {quote?.quote_number ?? t("detailsTitle")}
            </h2>

            {quote && (
              <p className="mt-1 text-sm text-muted-foreground">
                {quote.title}
              </p>
            )}
          </div>

          {quote && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[quote.status]}`}
            >
              {t(`status.${quote.status}`)}
            </span>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-md bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="flex min-h-64 items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="size-5 animate-spin" />
          {t("loading")}
        </div>
      ) : quote ? (
        <div className="space-y-6">
          <section className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-2">
              <FileText className="size-5 text-primary" />
              <h3 className="font-semibold">{t("quoteInformation")}</h3>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">{t("number")}</p>
                <p className="mt-1 font-medium">{quote.quote_number}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">{t("title")}</p>
                <p className="mt-1 font-medium">{quote.title}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">{t("validUntil")}</p>
                <p className="mt-1 font-medium">{formatDate(quote.valid_until)}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">{t("createdAt")}</p>
                <p className="mt-1 font-medium">
                  {quote.created_at ? formatDateTime(quote.created_at) : "—"}
                </p>
              </div>

              {quote.description && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <p className="text-xs text-muted-foreground">{t("description")}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">
                    {quote.description}
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <UserRound className="size-5 text-primary" />
              <h3 className="font-semibold">{t("client")}</h3>
            </div>

            {client ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">{t("client")}</p>
                  <p className="mt-1 font-medium">{client.name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t("contactPerson")}</p>
                  <p className="mt-1 font-medium">{client.contact_person || "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t("email")}</p>
                  <p className="mt-1 font-medium">{client.email || "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t("phone")}</p>
                  <p className="mt-1 font-medium">{client.phone || "—"}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t("clientUnavailable")}</p>
            )}
          </section>

          {event && (
            <section className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <CalendarDays className="size-5 text-primary" />
                <h3 className="font-semibold">{t("linkedEvent")}</h3>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{event.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatDateTime(event.starts_at)}
                  </p>
                </div>

                <Link
                  href={`/events/${event.id}`}
                  className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                >
                  {t("viewEvent")}
                  <ExternalLink className="size-3.5" />
                </Link>
              </div>
            </section>
          )}

          <section className="rounded-xl border bg-card p-5 shadow-sm">
            <h3 className="mb-4 font-semibold">{t("items")}</h3>

            {quote.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("noItems")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-3 py-3 font-medium">{t("item")}</th>
                      <th className="px-3 py-3 text-right font-medium">{t("quantity")}</th>
                      <th className="px-3 py-3 text-right font-medium">{t("unitPrice")}</th>
                      <th className="px-3 py-3 text-right font-medium">{t("total")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quote.items
                      .slice()
                      .sort((a, b) => a.position - b.position)
                      .map((item) => (
                        <tr key={item.id} className="border-b last:border-0">
                          <td className="px-3 py-3">
                            <p className="font-medium">{item.name}</p>
                            {item.description && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                {item.description}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums">
                            {item.quantity}
                            {item.unit ? ` ${t(`units.${item.unit}`)}` : ""}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums">
                            {formatMoney(item.unit_price)}
                          </td>
                          <td className="px-3 py-3 text-right font-medium tabular-nums">
                            {formatMoney(item.total_price)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="ml-auto mt-5 max-w-sm space-y-2 border-t pt-4 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">{t("subtotal")}</span>
                <span>{formatMoney(quote.subtotal)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">{t("discount")}</span>
                <span>{formatMoney(quote.discount_amount)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">{t("tax")}</span>
                <span>{formatMoney(quote.tax_amount)}</span>
              </div>
              <div className="flex justify-between gap-4 border-t pt-3 text-base font-semibold">
                <span>{t("grandTotal")}</span>
                <span>{formatMoney(quote.total_amount)}</span>
              </div>
            </div>
          </section>

          {(quote.notes || quote.terms) && (
            <section className="rounded-xl border bg-card p-5 shadow-sm">
              {quote.notes && (
                <div>
                  <h3 className="font-semibold">{t("notes")}</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                    {quote.notes}
                  </p>
                </div>
              )}

              {quote.terms && (
                <div className={quote.notes ? "mt-5 border-t pt-5" : ""}>
                  <h3 className="font-semibold">{t("terms")}</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                    {quote.terms}
                  </p>
                </div>
              )}
            </section>
          )}
        </div>
      ) : null}
    </AppShell>
  );
}
