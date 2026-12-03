
"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  FileText,
  Users,
  Wallet,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { apiRequest } from "@/lib/api/client";

type Event = {
  id: string;
  name: string;
  starts_at: string;
  ends_at: string;
  status: string;
  city: string | null;
};

type EventListResponse = {
  items: Event[];
  total: number;
};

type Quote = {
  id: string;
  quote_number: string;
  title: string;
  status: string;
  valid_until: string | null;
  total_amount: number;
};

type QuoteListResponse = {
  items: Quote[];
  total: number;
};

type ClientListResponse = {
  items: unknown[];
  total: number;
};

type FinancialOverview = {
  contracted_revenue: number;
  outstanding_receivables: number;
  expenses_outstanding: number;
};

type DashboardData = {
  eventsThisMonth: number;
  upcomingEvents: Event[];
  pendingQuotes: number;
  expiringQuotes: Quote[];
  activeClients: number;
  financial: FinancialOverview | null;
};

const emptyData: DashboardData = {
  eventsThisMonth: 0,
  upcomingEvents: [],
  pendingQuotes: 0,
  expiringQuotes: [],
  activeClients: 0,
  financial: null,
};

function getMonthRange() {
  const now = new Date();

  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    1,
  );

  const end = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0,
    23,
    59,
    59,
  );

  return {
    from: start.toISOString(),
    to: end.toISOString(),
  };
}

function getUpcomingRange() {
  return new Date().toISOString();
}

function getExpiringQuotes(quotes: Quote[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const limit = new Date(today);
  limit.setDate(limit.getDate() + 7);

  return quotes
    .filter((quote) => {
      if (!quote.valid_until) return false;

      const expiration = new Date(`${quote.valid_until}T00:00:00`);

      return expiration >= today && expiration <= limit;
    })
    .sort((a, b) => {
      return (
        new Date(a.valid_until!).getTime() -
        new Date(b.valid_until!).getTime()
      );
    });
}

export function DashboardOverview() {
  const t = useTranslations("Dashboard");
  const locale = useLocale();

  const [data, setData] = useState<DashboardData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setHasError(false);

      const month = getMonthRange();

      const results = await Promise.allSettled([
        apiRequest<EventListResponse>(
          `events/?offset=0&limit=1&starts_at_from=${encodeURIComponent(month.from)}&starts_at_to=${encodeURIComponent(month.to)}`,
        ),
        apiRequest<EventListResponse>(
          `events/?offset=0&limit=5&starts_at_from=${encodeURIComponent(getUpcomingRange())}`,
        ),
        apiRequest<QuoteListResponse>(
          "quotes/?offset=0&limit=100&status=sent",
        ),
        apiRequest<ClientListResponse>(
          "clients/?offset=0&limit=1&status=active",
        ),
        apiRequest<FinancialOverview>("finance/overview"),
      ]);

      const [
        monthEvents,
        upcomingEvents,
        quotes,
        clients,
        financial,
      ] = results;

      const successfulRequests = results.filter(
        (result) => result.status === "fulfilled",
      ).length;

      setHasError(successfulRequests === 0);

      const quoteData =
        quotes.status === "fulfilled" ? quotes.value : null;

      setData({
        eventsThisMonth:
          monthEvents.status === "fulfilled"
            ? monthEvents.value.total
            : 0,

        upcomingEvents:
          upcomingEvents.status === "fulfilled"
            ? upcomingEvents.value.items
            : [],

        pendingQuotes: quoteData?.total ?? 0,

        expiringQuotes: quoteData
          ? getExpiringQuotes(quoteData.items)
          : [],

        activeClients:
          clients.status === "fulfilled"
            ? clients.value.total
            : 0,

        financial:
          financial.status === "fulfilled"
            ? financial.value
            : null,
      });

      setLoading(false);
    }

    loadDashboard();
  }, []);

  const currencyFormatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
  });

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
  });

  const metrics = [
    {
      title: "eventsThisMonth",
      value: data.eventsThisMonth,
      description: "eventsRegisteredThisMonth",
      icon: CalendarDays,
      format: "number",
    },
    {
      title: "pendingQuotes",
      value: data.pendingQuotes,
      description: "awaitingApproval",
      icon: FileText,
      format: "number",
    },
    {
      title: "expiringQuotes",
      value: data.expiringQuotes.length,
      description: "expiringInSevenDays",
      icon: Clock3,
      format: "number",
    },
    {
      title: "expectedRevenue",
      value: data.financial?.contracted_revenue ?? 0,
      description: "contractedRevenue",
      icon: Wallet,
      format: "currency",
    },
    {
      title: "activeClients",
      value: data.activeClients,
      description: "registeredClients",
      icon: Users,
      format: "number",
    },
    {
      title: "outstandingReceivables",
      value: data.financial?.outstanding_receivables ?? 0,
      description: "awaitingPayment",
      icon: Wallet,
      format: "currency",
    },
  ] as const;

  function formatMetric(
    value: number,
    format: "number" | "currency",
  ) {
    if (format === "currency") {
      return currencyFormatter.format(value);
    }

    return new Intl.NumberFormat(locale).format(value);
  }

  function getStatusLabel(status: string) {
    const labels: Record<string, string> = {
      draft: "draft",
      confirmed: "confirmed",
      in_progress: "inProgress",
      completed: "completed",
      cancelled: "cancelled",
    };

    const key = labels[status];

    return key ? t(key) : status;
  }

  return (
    <div className="space-y-8">
      {hasError && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertCircle size={18} />
          {t("loadError")}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <div
              key={metric.title}
              className="rounded-xl border border-border bg-card p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">
                  {t(metric.title)}
                </p>

                <div className="rounded-lg bg-primary/10 p-2 text-primary">
                  <Icon size={19} />
                </div>
              </div>

              <p className="mt-4 text-2xl font-bold tracking-tight">
                {loading
                  ? "—"
                  : formatMetric(
                      Number(metric.value),
                      metric.format,
                    )}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {t(metric.description)}
              </p>
            </div>
          );
        })}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="rounded-xl border border-border bg-card shadow-sm">
          <div className="flex items-center justify-between border-b border-border p-5">
            <div>
              <h2 className="font-semibold">{t("nextEvents")}</h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {t("scheduledEvents")}
              </p>
            </div>

            <Link
              href="/events"
              className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              {t("viewAll")}
              <ArrowUpRight size={16} />
            </Link>
          </div>

          {loading ? (
            <div className="p-5 text-sm text-muted-foreground">
              {t("loading")}
            </div>
          ) : data.upcomingEvents.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              {t("noUpcomingEvents")}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data.upcomingEvents.map((event) => (
                <div
                  key={event.id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <h3 className="font-medium">{event.name}</h3>

                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <CalendarDays size={14} />
                        {dateFormatter.format(
                          new Date(event.starts_at),
                        )}
                      </span>

                      <span className="flex items-center gap-1">
                        <Clock3 size={14} />
                        {timeFormatter.format(
                          new Date(event.starts_at),
                        )}
                      </span>

                      {event.city && (
                        <span className="flex items-center gap-1">
                          {event.city}
                        </span>
                      )}
                    </div>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
                      event.status === "completed"
                        ? "bg-emerald-500/10 text-emerald-700"
                        : "bg-amber-500/10 text-amber-700"
                    }`}
                  >
                    {getStatusLabel(event.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card shadow-sm">
          <div className="flex items-center justify-between border-b border-border p-5">
            <div>
              <h2 className="font-semibold">
                {t("expiringQuotesTitle")}
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {t("expiringQuotesDescription")}
              </p>
            </div>

            <Clock3 size={19} className="text-primary" />
          </div>

          {loading ? (
            <div className="p-5 text-sm text-muted-foreground">
              {t("loading")}
            </div>
          ) : data.expiringQuotes.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              {t("noExpiringQuotes")}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data.expiringQuotes.map((quote) => (
                <div key={quote.id} className="p-5">
                  <p className="text-sm font-medium">
                    {quote.quote_number}
                  </p>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {quote.title}
                  </p>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">
                      {t("expiresOn")}{" "}
                      {dateFormatter.format(
                        new Date(`${quote.valid_until}T00:00:00`),
                      )}
                    </span>

                    <span className="text-sm font-semibold">
                      {currencyFormatter.format(
                        Number(quote.total_amount),
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-border p-5">
            <Link
              href="/quotes"
              className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              {t("viewAllQuotes")}
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
