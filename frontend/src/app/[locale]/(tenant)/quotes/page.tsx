
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  CalendarDays,
  CalendarX,
  CheckCircle,
  Copy,
  FileText,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash,
  XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import { QuoteFormModal } from "@/components/quotes/quote-form-modal";
import { apiRequest, ApiError } from "@/lib/api/client";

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
  items: Array<{
    id: string;
    product_id: string | null;
    menu_id: string | null;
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
};

type ListResponse<T> = {
  items: T[];
  total: number;
  offset: number;
  limit: number;
};

const PAGE_SIZE = 10;

const STATUSES: QuoteStatus[] = [
  "draft",
  "sent",
  "accepted",
  "rejected",
  "expired",
  "cancelled",
];

export default function QuotesPage() {
  const t = useTranslations("Quotes");

  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<QuoteStatus | "all">("all");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadQuotes = useCallback(async () => {
    setIsLoading(true);
    setError("");

    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(PAGE_SIZE),
    });

    if (search) params.set("search", search);
    if (status !== "all") params.set("status", status);

    try {
      const [quoteResponse, clientResponse] = await Promise.all([
        apiRequest<ListResponse<Quote>>(`quotes/?${params.toString()}`),
        apiRequest<ListResponse<Client>>(
          "clients/?offset=0&limit=100&status=all",
        ),
      ]);

      setQuotes(quoteResponse.items);
      setTotal(quoteResponse.total);
      setClients(clientResponse.items);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("loadError"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [offset, search, status, t]);

  useEffect(() => {
    void loadQuotes();
  }, [loadQuotes, reloadKey]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setOffset(0);
      setSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  function handleCreate() {
    setSelectedQuote(null);
    setIsFormOpen(true);
    setError("");
    setSuccess("");
  }

  function handleEdit(quote: Quote) {
    setSelectedQuote(quote);
    setIsFormOpen(true);
    setError("");
    setSuccess("");
  }

  function handleSaved() {
    const wasEditing = Boolean(selectedQuote);

    setIsFormOpen(false);
    setSelectedQuote(null);
    setSuccess(
      wasEditing ? t("updatedSuccess") : t("createdSuccess"),
    );
    setReloadKey((current) => current + 1);
  }

  function handleCloseForm() {
    setIsFormOpen(false);
    setSelectedQuote(null);
  }

  async function handleSend(quote: Quote) {
    if (!window.confirm(t("confirmSend", { number: quote.quote_number }))) {
      return;
    }

    setProcessingId(quote.id);
    setError("");
    setSuccess("");

    try {
      await apiRequest<Quote>(`quotes/${quote.id}/send`, {
        method: "POST",
      });

      setSuccess(t("sentSuccess"));
      setReloadKey((current) => current + 1);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("sendError"),
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleDuplicate(quote: Quote) {
    setProcessingId(quote.id);
    setError("");
    setSuccess("");

    try {
      const duplicated = await apiRequest<Quote>(
        `quotes/${quote.id}/duplicate`,
        { method: "POST" },
      );

      setSuccess(t("duplicatedSuccess"));
      setSelectedQuote(duplicated);
      setIsFormOpen(true);
      setReloadKey((current) => current + 1);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("duplicateError"),
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleStatusChange(
    quoteId: string,
    newStatus: string,
  ) {
    try {
      await apiRequest(
        `quotes/${quoteId}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status: newStatus,
          }),
        },
      );

      await loadQuotes();
    } catch {
      alert(t("statusUpdateError"));
    }
  }

  async function handleDeleteQuote(quoteId: string) {
    const confirmed = window.confirm(
      t("confirmDelete"),
    );

    if (!confirmed) return;

    try {
      await apiRequest(
        `quotes/${quoteId}`,
        {
          method: "DELETE",
        },
      );

      await loadQuotes();
    } catch {
      alert(t("deleteError"));
    }
  }

  function formatPrice(value: string | number) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "EUR",
    }).format(Number(value));
  }

  function formatDate(value: string | null) {
    if (!value) return "—";

    return new Intl.DateTimeFormat(undefined).format(
      new Date(`${value}T00:00:00`),
    );
  }

  function getClientName(clientId: string) {
    return clients.find((client) => client.id === clientId)?.name
      ?? t("unknownClient");
  }

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AppShell>
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">
          CaterFlow / {t("section")}
        </p>

        <h2 className="mt-2 text-2xl font-bold tracking-tight">
          {t("title")}
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          {t("titleDescription")}
        </p>
      </div>

      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold">{t("registered")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("total", { count: total })}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCreate}
              className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              <Plus className="size-4" />
              {t("create")}
            </button>

            <button
              type="button"
              onClick={() => setReloadKey((current) => current + 1)}
              disabled={isLoading}
              title={t("refresh")}
              aria-label={t("refresh")}
              className="flex size-10 items-center justify-center rounded-md border transition hover:bg-muted disabled:opacity-50"
            >
              <RefreshCw
                className={`size-4 ${isLoading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>

        <div className="mb-5 grid gap-2 sm:grid-cols-[1fr_190px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <select
            value={status}
            onChange={(event) => {
              setOffset(0);
              setStatus(event.target.value as QuoteStatus | "all");
            }}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">{t("allStatuses")}</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(`status.${value}`)}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 rounded-md bg-green-500/10 p-3 text-sm text-green-700"
          >
            {success}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="px-3 py-3 font-medium">{t("number")}</th>
                <th className="px-3 py-3 font-medium">{t("client")}</th>
                <th className="px-3 py-3 font-medium">{t("validUntil")}</th>
                <th className="px-3 py-3 font-medium">{t("totalAmount")}</th>
                <th className="px-3 py-3 font-medium">{t("statusLabel")}</th>
                <th className="px-3 py-3 text-right font-medium">
                  {t("actions")}
                </th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-10 text-center text-muted-foreground"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="size-4 animate-spin" />
                      {t("loading")}
                    </span>
                  </td>
                </tr>
              ) : quotes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-12 text-center">
                    <FileText className="mx-auto mb-3 size-8 text-muted-foreground/50" />
                    <p className="font-medium">{t("empty")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("emptyDescription")}
                    </p>
                  </td>
                </tr>
              ) : (
                quotes.map((quote) => {
                  const isProcessing = processingId === quote.id;

                  return (
                    <tr key={quote.id} className="border-b last:border-0">
                      <td className="px-3 py-4">
                        <p className="font-medium">{quote.quote_number}</p>
                        <p className="mt-1 max-w-xs truncate text-xs text-muted-foreground">
                          {quote.title}
                        </p>
                      </td>

                      <td className="px-3 py-4">
                        {getClientName(quote.client_id)}
                      </td>

                      <td className="px-3 py-4 text-muted-foreground">
                        {formatDate(quote.valid_until)}
                      </td>

                      <td className="px-3 py-4 font-medium">
                        {formatPrice(quote.total_amount)}
                      </td>

                      <td className="px-3 py-4">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                          {t(`status.${quote.status}`)}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <div className="flex justify-end gap-2">
                          {quote.status === "draft" && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleEdit(quote)}
                                disabled={isProcessing}
                                title={t("edit")}
                                aria-label={t("edit")}
                                className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
                              >
                                <Pencil className="size-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleSend(quote)}
                                disabled={isProcessing}
                                title={t("send")}
                                aria-label={t("send")}
                                className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:border-primary/30 hover:bg-primary/10 hover:text-primary disabled:opacity-50"
                              >
                                {isProcessing ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <Send className="size-4" />
                                )}
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleDuplicate(quote)}
                            disabled={isProcessing}
                            title={t("duplicate")}
                            aria-label={t("duplicate")}
                            className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
                          >
                            {isProcessing ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : (
                              <Copy className="size-4" />
                            )}
                          </button>

                          {quote.status === "draft" && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteQuote(quote.id)}
                              disabled={isProcessing}
                              title={t("delete")}
                              aria-label={t("delete")}
                              className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
                            >
                              {isProcessing ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <Trash className="size-4" />
                              )}
                            </button>
                          )}

                          {quote.status === "draft" && (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleSend(quote)}
                                disabled={isProcessing}
                                title={t("send")}
                                aria-label={t("send")}
                                className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
                              >
                                {isProcessing ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <Send className="size-4" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleDeleteQuote(quote.id)}
                                disabled={isProcessing}
                                title={t("delete")}
                                aria-label={t("delete")}
                                className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
                              >
                                <Trash className="size-4" />
                              </button>
                            </>
                          )}

                          {quote.status === "sent" && (
                            <>
                              <button
                                type="button"
                                // onClick={() => openAcceptModal(quote)}
                                disabled={isProcessing}
                                title={t("status.accepted")}
                                aria-label={t("status.accepted")}
                                className="flex size-9 items-center justify-center rounded-md border text-green-700 transition hover:bg-green-50 disabled:opacity-50"
                              >
                                <CheckCircle className="size-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleStatusChange(quote.id, "rejected")}
                                disabled={isProcessing}
                                title={t("status.rejected")}
                                aria-label={t("status.rejected")}
                                className="flex size-9 items-center justify-center rounded-md border text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                              >
                                <XCircle className="size-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleStatusChange(quote.id, "expired")}
                                disabled={isProcessing}
                                title={t("status.expired")}
                                aria-label={t("status.expired")}
                                className="flex size-9 items-center justify-center rounded-md border text-orange-600 transition hover:bg-muted disabled:opacity-50"
                              >
                                <CalendarX className="size-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleStatusChange(quote.id, "cancelled")}
                                disabled={isProcessing}
                                title={t("cancel")}
                                aria-label={t("cancel")}
                                className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
                              >
                                <Ban className="size-4" />
                              </button>
                            </>
                          )}

                          {quote.status === "accepted" /*&& quote.event_id*/ && (
                            <button
                              type="button"
                              // onClick={() => router.push(`/events/${quote.event_id}`)}
                              title={t("openEvent")}
                              aria-label={t("openEvent")}
                              className="flex size-9 items-center justify-center rounded-md border text-green-700 transition hover:bg-green-50"
                            >
                              <CalendarDays className="size-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p className="text-sm text-muted-foreground">
            {t("page", { current: currentPage, total: totalPages })}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={offset === 0 || isLoading}
              onClick={() =>
                setOffset((value) => Math.max(0, value - PAGE_SIZE))
              }
              className="rounded-md border px-3 py-2 text-sm disabled:opacity-40"
            >
              {t("previous")}
            </button>

            <button
              type="button"
              disabled={offset + PAGE_SIZE >= total || isLoading}
              onClick={() => setOffset((value) => value + PAGE_SIZE)}
              className="rounded-md border px-3 py-2 text-sm disabled:opacity-40"
            >
              {t("next")}
            </button>
          </div>
        </footer>
      </section>

      {isFormOpen && (
        <QuoteFormModal
          quote={selectedQuote}
          onClose={handleCloseForm}
          onSuccess={handleSaved}
        />
      )}
    </AppShell>
  );
}
