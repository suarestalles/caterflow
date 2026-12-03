
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import { apiRequest, ApiError } from "@/lib/api/client";

type ExpenseCategory =
  | "food"
  | "beverages"
  | "transport"
  | "fuel"
  | "equipment_rental"
  | "decoration"
  | "parking"
  | "disposables"
  | "external_services"
  | "other";

type ExpenseStatus = "pending" | "partially_paid" | "paid";

type Expense = {
  id: string;
  event_id: string | null;
  category: ExpenseCategory;
  description: string;
  amount: string;
  incurred_at: string;
  due_date: string | null;
  supplier_name: string | null;
  invoice_reference: string | null;
  notes: string | null;
};

type ExpenseBalance = {
  expense_id: string;
  expense_amount: string;
  total_paid: string;
  outstanding: string;
  status: ExpenseStatus;
};

type ExpenseListResponse = {
  items: Expense[];
  total: number;
  offset: number;
  limit: number;
};

type Event = {
  id: string;
  name: string;
  starts_at: string;
  status: string;
};

type EventListResponse = {
  items: Event[];
  total: number;
  offset: number;
  limit: number;
};

type ExpensePaymentMethod =
  | "cash"
  | "card"
  | "bank_transfer"
  | "other";

type ExpensePaymentForm = {
  amount: string;
  paid_at: string;
  method: ExpensePaymentMethod;
  external_reference: string;
  notes: string;
};

type ExpenseForm = {
  event_id: string;
  category: ExpenseCategory;
  description: string;
  amount: string;
  incurred_at: string;
  due_date: string;
  supplier_name: string;
  invoice_reference: string;
  notes: string;
};

const API_PAGE_SIZE = 100;
const TABLE_PAGE_SIZE = 10;

const CATEGORIES: ExpenseCategory[] = [
  "food",
  "beverages",
  "transport",
  "fuel",
  "equipment_rental",
  "decoration",
  "parking",
  "disposables",
  "external_services",
  "other",
];

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getLocalDateTime() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;

  return new Date(now.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function toISODateTime(value: string) {
  return new Date(value).toISOString();
}

export default function PayablesPage() {
  const t = useTranslations("Finance.payablesPage");
  const locale = useLocale();

  const [items, setItems] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<
    Record<string, ExpenseBalance>
  >({});
  const [events, setEvents] = useState<Event[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  const [selectedExpense, setSelectedExpense] =
    useState<Expense | null>(null);

  const [isSaving, setIsSaving] = useState(false);

  const [expenseForm, setExpenseForm] = useState<ExpenseForm>({
    event_id: "",
    category: "food",
    description: "",
    amount: "",
    incurred_at: getToday(),
    due_date: "",
    supplier_name: "",
    invoice_reference: "",
    notes: "",
  });

  const [paymentForm, setPaymentForm] =
    useState<ExpensePaymentForm>({
      amount: "",
      paid_at: getLocalDateTime(),
      method: "bank_transfer",
      external_reference: "",
      notes: "",
    });

  const formatCurrency = (value: string | number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "EUR",
    }).format(Number(value));

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));

  const fetchEvents = useCallback(async () => {
    try {
      const response = await apiRequest<EventListResponse>(
        "events/?offset=0&limit=100",
      );
      return response.items;
    } catch {
      return null;
    }
  }, []);

  const fetchExpenses = useCallback(async () => {
    const firstPage = await apiRequest<ExpenseListResponse>(
      `expenses/?offset=0&limit=${API_PAGE_SIZE}`,
    );

    const allItems = [...firstPage.items];
    let offset = firstPage.items.length;

    while (offset < firstPage.total) {
      const response = await apiRequest<ExpenseListResponse>(
        `expenses/?offset=${offset}&limit=${API_PAGE_SIZE}`,
      );

      if (response.items.length === 0) break;

      allItems.push(...response.items);
      offset += response.items.length;
    }

    const balanceEntries = await Promise.all(
      allItems.map(async (expense) => {
        try {
          const balance = await apiRequest<ExpenseBalance>(
            `expenses/${expense.id}/balance`,
          );
          return [expense.id, balance] as const;
        } catch {
          return [expense.id, null] as const;
        }
      }),
    );

    const nextBalances: Record<string, ExpenseBalance> = {};

    for (const [id, balance] of balanceEntries) {
      if (balance) nextBalances[id] = balance;
    }

    return {
      items: allItems,
      balances: nextBalances,
    };
  }, []);

  const loadExpenses = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const data = await fetchExpenses();
      setItems(data.items);
      setBalances(data.balances);
      setCurrentPage(1);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("loadError"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchExpenses, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      const [expensesResult, eventsResult] = await Promise.allSettled([
        fetchExpenses(),
        fetchEvents(),
      ]);

      if (cancelled) return;

      if (expensesResult.status === "fulfilled") {
        setItems(expensesResult.value.items);
        setBalances(expensesResult.value.balances);
        setCurrentPage(1);
      } else {
        const err = expensesResult.reason;
        setError(
          err instanceof ApiError ? err.message : t("loadError"),
        );
      }

      if (eventsResult.status === "fulfilled" && eventsResult.value) {
        setEvents(eventsResult.value);
      }

      setIsLoading(false);
    }

    void loadInitialData();

    return () => {
      cancelled = true;
    };
  }, [fetchExpenses, fetchEvents, t]);

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const today = getToday();

    return items.filter((expense) => {
      const balance = balances[expense.id];

      const isOverdue =
        Boolean(expense.due_date) &&
        expense.due_date! < today &&
        Number(balance?.outstanding ?? expense.amount) > 0;

      const status = balance?.status ?? "pending";
      const effectiveStatus = isOverdue ? "overdue" : status;

      const matchesStatus =
        statusFilter === "all" ||
        effectiveStatus === statusFilter;

      const matchesCategory =
        categoryFilter === "all" || expense.category === categoryFilter;

      const eventName =
        events.find((event) => event.id === expense.event_id)?.name ?? "";

      const matchesSearch =
        !normalizedSearch ||
        expense.description.toLowerCase().includes(normalizedSearch) ||
        (expense.supplier_name ?? "")
          .toLowerCase()
          .includes(normalizedSearch) ||
        eventName.toLowerCase().includes(normalizedSearch);

      return matchesStatus && matchesSearch && matchesCategory;
    });
  }, [items, balances, search, statusFilter, categoryFilter, events]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / TABLE_PAGE_SIZE),
  );

  const visibleItems = filteredItems.slice(
    (currentPage - 1) * TABLE_PAGE_SIZE,
    currentPage * TABLE_PAGE_SIZE,
  );

  const totals = useMemo(() => {
    return items.reduce(
      (result, expense) => {
        const balance = balances[expense.id];

        result.amount += Number(expense.amount);
        result.paid += Number(balance?.total_paid ?? 0);
        result.outstanding += Number(
          balance?.outstanding ?? expense.amount,
        );

        return result;
      },
      { amount: 0, paid: 0, outstanding: 0 },
    );
  }, [items, balances]);

  function getEffectiveStatus(expense: Expense) {
    const balance = balances[expense.id];
    const today = getToday();

    const isOverdue =
      Boolean(expense.due_date) &&
      expense.due_date! < today &&
      Number(balance?.outstanding ?? expense.amount) > 0;

    return isOverdue ? "overdue" : balance?.status ?? "pending";
  }

  function openExpenseModal() {
    setExpenseForm({
      event_id: "",
      category: "food",
      description: "",
      amount: "",
      incurred_at: getToday(),
      due_date: "",
      supplier_name: "",
      invoice_reference: "",
      notes: "",
    });

    setError("");
    setSuccess("");
    setIsExpenseModalOpen(true);
  }

  function openPaymentModal(expense: Expense) {
    const balance = balances[expense.id];
    const outstanding = Number(
      balance?.outstanding ?? expense.amount,
    );

    setSelectedExpense(expense);

    setPaymentForm({
      amount: outstanding.toFixed(2),
      paid_at: getLocalDateTime(),
      method: "bank_transfer",
      external_reference: "",
      notes: "",
    });

    setError("");
    setSuccess("");
    setIsPaymentModalOpen(true);
  }

  async function handleCreateExpense(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      !expenseForm.description.trim() ||
      !expenseForm.amount ||
      Number(expenseForm.amount) <= 0 ||
      !expenseForm.incurred_at
    ) {
      setError(t("validationError"));
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      await apiRequest<Expense>("expenses/", {
        method: "POST",
        body: JSON.stringify({
          event_id: expenseForm.event_id || null,
          category: expenseForm.category,
          description: expenseForm.description.trim(),
          amount: Number(expenseForm.amount).toFixed(2),
          incurred_at: expenseForm.incurred_at,
          due_date: expenseForm.due_date || null,
          supplier_name: expenseForm.supplier_name.trim() || null,
          invoice_reference:
            expenseForm.invoice_reference.trim() || null,
          notes: expenseForm.notes.trim() || null,
        }),
      });

      setIsExpenseModalOpen(false);
      setSuccess(t("createdSuccess"));

      await loadExpenses();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("createError"),
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRegisterPayment(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!selectedExpense) return;

    const balance = balances[selectedExpense.id];
    const outstanding = Number(
      balance?.outstanding ?? selectedExpense.amount,
    );
    const amount = Number(paymentForm.amount);

    if (!amount || amount <= 0 || amount > outstanding) {
      setError(t("invalidPaymentAmount"));
      return;
    }

    if (!paymentForm.paid_at) {
      setError(t("paymentDateRequired"));
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      await apiRequest("expense-payments/", {
        method: "POST",
        body: JSON.stringify({
          expense_id: selectedExpense.id,
          amount: amount.toFixed(2),
          paid_at: toISODateTime(paymentForm.paid_at),
          method: paymentForm.method,
          external_reference:
            paymentForm.external_reference.trim() || null,
          notes: paymentForm.notes.trim() || null,
        }),
      });

      setIsPaymentModalOpen(false);
      setSelectedExpense(null);
      setSuccess(t("paymentSuccess"));

      await loadExpenses();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("paymentError"),
      );
    } finally {
      setIsSaving(false);
    }
  }

  const statusClass: Record<string, string> = {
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

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadExpenses()}
            disabled={isLoading}
            className="flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw
              className={`size-4 ${isLoading ? "animate-spin" : ""}`}
            />
            {t("refresh")}
          </button>

          <button
            type="button"
            onClick={openExpenseModal}
            className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            <Plus className="size-4" />
            {t("newExpense")}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="font-semibold underline underline-offset-4"
          >
            {t("dismiss")}
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-6 flex items-center justify-between gap-3 rounded-md bg-emerald-500/10 p-4 text-sm text-emerald-700"
        >
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label={t("dismiss")}
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-sm text-muted-foreground">
            {t("totalExpenses")}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums">
            {formatCurrency(totals.amount)}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-sm text-muted-foreground">
            {t("totalPaid")}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">
            {formatCurrency(totals.paid)}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-sm text-muted-foreground">
            {t("totalOutstanding")}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-amber-700">
            {formatCurrency(totals.outstanding)}
          </p>
        </div>
      </div>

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

          <div className="flex justify-end gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
              >
              <option value="all">{t("allCategories")}</option>

              {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                  {t(`categories.${category}`)}
                  </option>
              ))}
            </select>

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
        </div>

        {isLoading ? (
          <div className="px-4 py-16 text-center text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" />
              {t("loading")}
            </span>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="px-4 py-16 text-center">
            <Wallet className="mx-auto mb-3 size-8 text-muted-foreground/50" />
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("emptyDescription")}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-sm">
                <thead className="bg-muted/40 text-left text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      {t("descriptionColumn")}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {t("category")}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {t("supplier")}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {t("dueDate")}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t("amount")}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t("paid")}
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
                  {visibleItems.map((expense) => {
                    const balance = balances[expense.id];
                    const status = getEffectiveStatus(expense);
                    const outstanding = Number(
                      balance?.outstanding ?? expense.amount,
                    );
                    const eventName =
                      events.find(
                        (event) => event.id === expense.event_id,
                      )?.name;

                    return (
                      <tr
                        key={expense.id}
                        className="transition hover:bg-muted/20"
                      >
                        <td className="px-4 py-3">
                          <p className="font-medium">
                            {expense.description}
                          </p>
                          {eventName && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {eventName}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          {t(`categories.${expense.category}`)}
                        </td>

                        <td className="px-4 py-3 text-muted-foreground">
                          {expense.supplier_name || "—"}
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          {expense.due_date
                            ? formatDate(expense.due_date)
                            : "—"}
                        </td>

                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatCurrency(expense.amount)}
                        </td>

                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatCurrency(balance?.total_paid ?? "0")}
                        </td>

                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatCurrency(
                            balance?.outstanding ?? expense.amount,
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClass[status]}`}
                          >
                            {t(
                              `statuses.${status === "partially_paid" ? "partiallyPaid" : status}`,
                            )}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right">
                          {outstanding > 0 ? (
                            <button
                              type="button"
                              onClick={() => openPaymentModal(expense)}
                              className="whitespace-nowrap rounded-md border border-primary/30 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/5"
                            >
                              {t("registerPayment")}
                            </button>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              {t("fullyPaid")}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                {t("results", { count: filteredItems.length })}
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

      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-xl border bg-card shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h3 className="text-lg font-semibold">
                  {t("newExpense")}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("createDescription")}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsExpenseModalOpen(false)}
                disabled={isSaving}
                aria-label={t("close")}
                className="rounded-md p-2 transition hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleCreateExpense}>
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-sm font-medium">
                    {t("descriptionField")} *
                  </span>
                  <input
                    required
                    maxLength={255}
                    value={expenseForm.description}
                    onChange={(event) =>
                      setExpenseForm((form) => ({
                        ...form,
                        description: event.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                    placeholder={t("descriptionPlaceholder")}
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-sm font-medium">
                    {t("category")} *
                  </span>
                  <select
                    required
                    value={expenseForm.category}
                    onChange={(event) =>
                      setExpenseForm((form) => ({
                        ...form,
                        category: event.target.value as ExpenseCategory,
                      }))
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {t(`categories.${category}`)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="text-sm font-medium">
                    {t("amount")} (€) *
                  </span>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={expenseForm.amount}
                    onChange={(event) =>
                      setExpenseForm((form) => ({
                        ...form,
                        amount: event.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                    placeholder="0.00"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-sm font-medium">
                    {t("incurredAt")} *
                  </span>
                  <input
                    required
                    type="date"
                    value={expenseForm.incurred_at}
                    onChange={(event) =>
                      setExpenseForm((form) => ({
                        ...form,
                        incurred_at: event.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-sm font-medium">
                    {t("dueDate")}
                  </span>
                  <input
                    type="date"
                    value={expenseForm.due_date}
                    onChange={(event) =>
                      setExpenseForm((form) => ({
                        ...form,
                        due_date: event.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-sm font-medium">
                    {t("supplier")}
                  </span>
                  <input
                    maxLength={150}
                    value={expenseForm.supplier_name}
                    onChange={(event) =>
                      setExpenseForm((form) => ({
                        ...form,
                        supplier_name: event.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                    placeholder={t("supplierPlaceholder")}
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-sm font-medium">
                    {t("invoiceReference")}
                  </span>
                  <input
                    maxLength={150}
                    value={expenseForm.invoice_reference}
                    onChange={(event) =>
                      setExpenseForm((form) => ({
                        ...form,
                        invoice_reference: event.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                  />
                </label>

                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-sm font-medium">
                    {t("relatedEvent")}
                  </span>
                  <select
                    value={expenseForm.event_id}
                    onChange={(event) =>
                      setExpenseForm((form) => ({
                        ...form,
                        event_id: event.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                  >
                    <option value="">{t("noRelatedEvent")}</option>
                    {events.map((event) => (
                      <option key={event.id} value={event.id}>
                        {event.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-sm font-medium">
                    {t("notes")}
                  </span>
                  <textarea
                    rows={3}
                    value={expenseForm.notes}
                    onChange={(event) =>
                      setExpenseForm((form) => ({
                        ...form,
                        notes: event.target.value,
                      }))
                    }
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t p-5">
                <button
                  type="button"
                  onClick={() => setIsExpenseModalOpen(false)}
                  disabled={isSaving}
                  className="rounded-md border px-4 py-2 text-sm font-medium transition hover:bg-muted"
                >
                  {t("cancel")}
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
                >
                  {isSaving && (
                    <Loader2 className="size-4 animate-spin" />
                  )}
                  {isSaving ? t("saving") : t("saveExpense")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isPaymentModalOpen && selectedExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-xl border bg-card shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h3 className="text-lg font-semibold">
                  {t("registerPayment")}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {selectedExpense.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                disabled={isSaving}
                aria-label={t("close")}
                className="rounded-md p-2 transition hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterPayment}>
              <div className="space-y-4 p-5">
                <div className="rounded-lg bg-muted/50 p-4">
                  <p className="text-sm text-muted-foreground">
                    {t("remainingBalance")}
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums">
                    {formatCurrency(
                      balances[selectedExpense.id]?.outstanding ??
                        selectedExpense.amount,
                    )}
                  </p>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">
                    {t("paymentAmount")} (€) *
                  </span>
                  <input
                    required
                    type="number"
                    min="0.01"
                    max={
                      balances[selectedExpense.id]?.outstanding ??
                      selectedExpense.amount
                    }
                    step="0.01"
                    value={paymentForm.amount}
                    onChange={(event) =>
                      setPaymentForm((form) => ({
                        ...form,
                        amount: event.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("partialPaymentHint")}
                  </p>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">
                    {t("paymentDate")} *
                  </span>
                  <input
                    required
                    type="datetime-local"
                    value={paymentForm.paid_at}
                    onChange={(event) =>
                      setPaymentForm((form) => ({
                        ...form,
                        paid_at: event.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">
                    {t("paymentMethod")} *
                  </span>
                  <select
                    required
                    value={paymentForm.method}
                    onChange={(event) =>
                      setPaymentForm((form) => ({
                        ...form,
                        method: event.target.value as ExpensePaymentMethod,
                      }))
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                  >
                    <option value="bank_transfer">
                      {t("methods.bankTransfer")}
                    </option>
                    <option value="card">{t("methods.card")}</option>
                    <option value="cash">{t("methods.cash")}</option>
                    <option value="other">{t("methods.other")}</option>
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">
                    {t("externalReference")}
                  </span>
                  <input
                    maxLength={150}
                    value={paymentForm.external_reference}
                    onChange={(event) =>
                      setPaymentForm((form) => ({
                        ...form,
                        external_reference: event.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">
                    {t("notes")}
                  </span>
                  <textarea
                    rows={3}
                    value={paymentForm.notes}
                    onChange={(event) =>
                      setPaymentForm((form) => ({
                        ...form,
                        notes: event.target.value,
                      }))
                    }
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t p-5">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  disabled={isSaving}
                  className="rounded-md border px-4 py-2 text-sm font-medium transition hover:bg-muted"
                >
                  {t("cancel")}
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
                >
                  {isSaving && (
                    <Loader2 className="size-4 animate-spin" />
                  )}
                  {isSaving ? t("saving") : t("confirmPayment")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
