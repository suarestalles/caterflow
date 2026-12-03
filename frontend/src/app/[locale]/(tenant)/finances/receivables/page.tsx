
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  Search,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import { apiRequest, ApiError } from "@/lib/api/client";
import { Link } from "@/i18n/navigation";

type ReceivableStatus = "pending" | "partially_paid" | "overdue" | "paid";

type Receivable = {
  installment_id: string;
  payment_schedule_id: string;
  event_id: string;
  event_name: string;
  quote_id: string;
  quote_number: string;
  client_name: string;
  installment_number: number;
  due_date: string;
  currency: string;
  amount: string;
  received_amount: string;
  refunded_amount: string;
  discount_amount: string;
  outstanding: string;
  status: ReceivableStatus;
};

type ReceivablesResponse = {
  items: Receivable[];
  total: number;
  offset: number;
  limit: number;
};

const API_PAGE_SIZE = 100;
const TABLE_PAGE_SIZE = 10;

export default function ReceivablesPage() {
  const t = useTranslations("Finance.receivablesPage");
  const locale = useLocale();

  const [items, setItems] = useState<Receivable[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const formatCurrency = (value: string, currency: string) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
    }).format(Number(value));

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${value}T00:00:00Z`));

  const fetchReceivables = useCallback(async () => {
    const firstPage = await apiRequest<ReceivablesResponse>(
      `finance/receivables?offset=0&limit=${API_PAGE_SIZE}`,
    );

    const allItems = [...firstPage.items];
    let offset = firstPage.items.length;

    while (offset < firstPage.total) {
      const response = await apiRequest<ReceivablesResponse>(
        `finance/receivables?offset=${offset}&limit=${API_PAGE_SIZE}`,
      );

      if (response.items.length === 0) break;

      allItems.push(...response.items);
      offset += response.items.length;
    }

    return allItems;
  }, []);

  const loadReceivables = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const data = await fetchReceivables();
      setItems(data);
      setCurrentPage(1);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("loadError"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchReceivables, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialReceivables() {
      try {
        const data = await fetchReceivables();

        if (!cancelled) {
          setItems(data);
          setCurrentPage(1);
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

    void loadInitialReceivables();

    return () => {
      cancelled = true;
    };
  }, [fetchReceivables, t]);

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      const matchesSearch =
        !normalizedSearch ||
        item.client_name.toLowerCase().includes(normalizedSearch) ||
        item.event_name.toLowerCase().includes(normalizedSearch) ||
        item.quote_number.toLowerCase().includes(normalizedSearch);

      return matchesStatus && matchesSearch;
    });
  }, [items, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / TABLE_PAGE_SIZE),
  );

  const visibleItems = filteredItems.slice(
    (currentPage - 1) * TABLE_PAGE_SIZE,
    currentPage * TABLE_PAGE_SIZE,
  );

  const statusClass: Record<ReceivableStatus, string> = {
    pending: "bg-muted text-muted-foreground",
    partially_paid: "bg-amber-500/10 text-amber-700",
    overdue: "bg-destructive/10 text-destructive",
    paid: "bg-emerald-500/10 text-emerald-700",
  };

  return (
    <AppShell>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">
            CaterFlow / {t("section")}
          </p>

          <h2 className="mt-2 text-2xl font-bold tracking-tight">
            {t("title")}
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {t("description")}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadReceivables()}
          disabled={isLoading}
          className="flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw
            className={`size-4 ${isLoading ? "animate-spin" : ""}`}
          />
          {t("refresh")}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadReceivables()}
            className="font-semibold underline underline-offset-4"
          >
            {t("retry")}
          </button>
        </div>
      )}

      <section className="rounded-xl border bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder={t("searchPlaceholder")}
              className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none transition focus:border-primary"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setCurrentPage(1);
            }}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
          >
            <option value="all">{t("allStatuses")}</option>
            <option value="pending">{t("statuses.pending")}</option>
            <option value="partially_paid">
              {t("statuses.partiallyPaid")}
            </option>
            <option value="overdue">{t("statuses.overdue")}</option>
            <option value="paid">{t("statuses.paid")}</option>
          </select>
        </div>

        {isLoading ? (
          <div className="px-4 py-16 text-center text-sm text-muted-foreground">
            {t("loading")}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="px-4 py-16 text-center">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("emptyDescription")}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-sm">
                <thead className="bg-muted/40 text-left text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      {t("client")}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {t("event")}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {t("installment")}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {t("dueDate")}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t("amount")}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t("received")}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t("outstanding")}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {t("status")}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t("actions")}
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {visibleItems.map((item) => (
                    <tr
                      key={item.installment_id}
                      className="transition hover:bg-muted/20"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium">{item.client_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.quote_number}
                        </p>
                      </td>

                      <td className="px-4 py-3">
                        {item.event_name}
                      </td>

                      <td className="px-4 py-3">
                        {t("installmentNumber", {
                          number: item.installment_number,
                        })}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatDate(item.due_date)}
                      </td>

                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(item.amount, item.currency)}
                      </td>

                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(
                          item.received_amount,
                          item.currency,
                        )}
                      </td>

                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {formatCurrency(
                          item.outstanding,
                          item.currency,
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClass[item.status]}`}
                        >
                          {t(`statuses.${item.status === "partially_paid" ? "partiallyPaid" : item.status}`)}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/events/${item.event_id}`}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-primary hover:underline"
                        >
                          {t("viewEvent")}
                          <ExternalLink className="size-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                {t("results", {
                  count: filteredItems.length,
                })}
              </p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  disabled={currentPage === 1}
                  className="flex size-9 items-center justify-center rounded-md border transition hover:bg-muted disabled:opacity-40"
                  aria-label={t("previousPage")}
                >
                  <ChevronLeft className="size-4" />
                </button>

                <span className="text-sm tabular-nums">
                  {t("page", {
                    current: currentPage,
                    total: totalPages,
                  })}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1),
                    )
                  }
                  disabled={currentPage === totalPages}
                  className="flex size-9 items-center justify-center rounded-md border transition hover:bg-muted disabled:opacity-40"
                  aria-label={t("nextPage")}
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </AppShell>
  );
}
