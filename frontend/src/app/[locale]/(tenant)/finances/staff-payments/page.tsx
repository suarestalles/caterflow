
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  History,
  RefreshCw,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import { apiRequest, ApiError } from "@/lib/api/client";

type Employee = {
  id: string;
  name: string;
  employment_type: "employee" | "freelancer";
};

type Event = {
  id: string;
  name: string;
  starts_at: string;
};

type Assignment = {
  id: string;
  event_id: string;
  employee_id: string;
  position: string;
  status: "assigned" | "confirmed" | "completed" | "cancelled";
  planned_hours: string;
  actual_hours: string | null;
  compensation_type: "hourly" | "fixed";
  compensation_rate: string;
  planned_compensation: string;
  actual_compensation: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type CompensationBalance = {
  assignment_id: string;
  compensation_due: string;
  total_paid: string;
  outstanding: string;
  status: "pending" | "partially_paid" | "paid";
};

type CompensationPayment = {
  id: string;
  assignment_id: string;
  amount: string;
  paid_at: string;
  method: "cash" | "card" | "bank_transfer" | "other";
  notes: string | null;
  created_at: string;
};

type AssignmentRow = {
  assignment: Assignment;
  employee: Employee | undefined;
  event: Event | undefined;
  balance: CompensationBalance;
};

type PaymentForm = {
  amount: string;
  paid_at: string;
  method: "cash" | "card" | "bank_transfer" | "other";
  notes: string;
};

const API_PAGE_SIZE = 100;
const TABLE_PAGE_SIZE = 10;

function getMadridDateTimeValue() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
}

function madridDateTimeToIso(value: string) {
  const [datePart, timePart] = value.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);

  const utcGuess = Date.UTC(year, month - 1, day, hour, minute);

  function getOffset(date: Date) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Madrid",
      timeZoneName: "longOffset",
    }).formatToParts(date);

    const offset = parts.find(
      (part) => part.type === "timeZoneName",
    )?.value;

    const match = offset?.match(/GMT([+-])(\d{2}):(\d{2})/);

    if (!match) return 0;

    const minutes = Number(match[2]) * 60 + Number(match[3]);

    return match[1] === "+" ? minutes : -minutes;
  }

  const firstOffset = getOffset(new Date(utcGuess));
  const firstCandidate = new Date(utcGuess - firstOffset * 60_000);
  const finalOffset = getOffset(firstCandidate);

  return new Date(utcGuess - finalOffset * 60_000).toISOString();
}

async function fetchAllPages<T>(
  path: (offset: number) => string,
): Promise<T[]> {
  const firstPage = await apiRequest<{
    items: T[];
    total: number;
  }>(path(0));

  const items = [...firstPage.items];
  let offset = firstPage.items.length;

  while (offset < firstPage.total) {
    const response = await apiRequest<{
      items: T[];
      total: number;
    }>(path(offset));

    if (response.items.length === 0) break;

    items.push(...response.items);
    offset += response.items.length;
  }

  return items;
}

export default function StaffPaymentsPage() {
  const t = useTranslations("Finance.staffPaymentsPage");
  const locale = useLocale();

  const [rows, setRows] = useState<AssignmentRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedAssignment, setSelectedAssignment] =
    useState<AssignmentRow | null>(null);

  const [paymentForm, setPaymentForm] = useState<PaymentForm>({
    amount: "",
    paid_at: getMadridDateTimeValue(),
    method: "bank_transfer",
    notes: "",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [historyAssignment, setHistoryAssignment] =
    useState<AssignmentRow | null>(null);
  const [paymentHistory, setPaymentHistory] =
    useState<CompensationPayment[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);

  const formatCurrency = (value: string | number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "EUR",
    }).format(Number(value));

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeZone: "Europe/Madrid",
    }).format(new Date(value));

  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Europe/Madrid",
    }).format(new Date(value));

  const fetchData = useCallback(async () => {
    const [assignments, employees, events] = await Promise.all([
      fetchAllPages<Assignment>((offset) =>
        `event-staff-assignments/?offset=${offset}&limit=${API_PAGE_SIZE}&status=completed`,
      ),
      fetchAllPages<Employee>((offset) =>
        `employees/?offset=${offset}&limit=${API_PAGE_SIZE}&status=all`,
      ),
      fetchAllPages<Event>((offset) =>
        `events/?offset=${offset}&limit=${API_PAGE_SIZE}`,
      ),
    ]);

    const eligibleAssignments = assignments.filter(
      (assignment) =>
        assignment.status === "completed" &&
        assignment.actual_compensation !== null,
    );

    const balances = await Promise.all(
      eligibleAssignments.map((assignment) =>
        apiRequest<CompensationBalance>(
          `employee-compensation-payments/assignments/${assignment.id}/balance`,
        ),
      ),
    );

    const employeeMap = new Map(
      employees.map((employee) => [employee.id, employee]),
    );

    const eventMap = new Map(
      events.map((event) => [event.id, event]),
    );

    return eligibleAssignments.map((assignment, index) => ({
      assignment,
      employee: employeeMap.get(assignment.employee_id),
      event: eventMap.get(assignment.event_id),
      balance: balances[index],
    }));
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const nextRows = await fetchData();
      setRows(nextRows);
      setCurrentPage(1);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("loadError"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchData, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      try {
        const nextRows = await fetchData();

        if (!cancelled) {
          setRows(nextRows);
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

    void loadInitialData();

    return () => {
      cancelled = true;
    };
  }, [fetchData, t]);

  const filteredRows = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return rows.filter((row) => {
      const matchesStatus =
        statusFilter === "all" ||
        row.balance.status === statusFilter;

      const matchesSearch =
        !normalizedSearch ||
        row.employee?.name.toLowerCase().includes(normalizedSearch) ||
        row.event?.name.toLowerCase().includes(normalizedSearch) ||
        row.assignment.position.toLowerCase().includes(normalizedSearch);

      return matchesStatus && matchesSearch;
    });
  }, [rows, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / TABLE_PAGE_SIZE),
  );

  const visibleRows = filteredRows.slice(
    (currentPage - 1) * TABLE_PAGE_SIZE,
    currentPage * TABLE_PAGE_SIZE,
  );

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, row) => ({
          due: acc.due + Number(row.balance.compensation_due),
          paid: acc.paid + Number(row.balance.total_paid),
          outstanding:
            acc.outstanding + Number(row.balance.outstanding),
        }),
        { due: 0, paid: 0, outstanding: 0 },
      ),
    [rows],
  );

  const statusClass: Record<CompensationBalance["status"], string> = {
    pending: "bg-muted text-muted-foreground",
    partially_paid: "bg-amber-500/10 text-amber-700",
    paid: "bg-emerald-500/10 text-emerald-700",
  };

  function openPaymentModal(row: AssignmentRow) {
    setSelectedAssignment(row);
    setPaymentForm({
      amount: row.balance.outstanding,
      paid_at: getMadridDateTimeValue(),
      method: "bank_transfer",
      notes: "",
    });
    setFormError("");
  }

  async function submitPayment() {
    if (!selectedAssignment) return;

    setFormError("");

    const amount = Number(paymentForm.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError(t("invalidAmount"));
      return;
    }

    if (amount > Number(selectedAssignment.balance.outstanding)) {
      setFormError(t("amountExceedsBalance"));
      return;
    }

    if (!paymentForm.paid_at) {
      setFormError(t("dateRequired"));
      return;
    }

    setIsSaving(true);

    try {
      await apiRequest<CompensationPayment>(
        "employee-compensation-payments/",
        {
          method: "POST",
          body: JSON.stringify({
            assignment_id: selectedAssignment.assignment.id,
            amount: paymentForm.amount,
            paid_at: madridDateTimeToIso(paymentForm.paid_at),
            method: paymentForm.method,
            notes: paymentForm.notes.trim() || null,
          }),
        },
      );

      setSelectedAssignment(null);
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : t("paymentError"),
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function openHistory(row: AssignmentRow) {
    setHistoryAssignment(row);
    setPaymentHistory([]);
    setIsHistoryLoading(true);

    try {
      const payments = await apiRequest<CompensationPayment[]>(
        `employee-compensation-payments/assignments/${row.assignment.id}`,
      );

      setPaymentHistory(payments);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("historyError"),
      );
      setHistoryAssignment(null);
    } finally {
      setIsHistoryLoading(false);
    }
  }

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
          onClick={() => void loadData()}
          disabled={isLoading}
          className="inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw className={`size-4 ${isLoading ? "animate-spin" : ""}`} />
          {t("refresh")}
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {t("totalCompensation")}
            </p>
            <Wallet className="size-5 text-primary" />
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums">
            {formatCurrency(totals.due)}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-sm text-muted-foreground">
            {t("totalPaid")}
          </p>
          <p className="mt-3 text-2xl font-bold tabular-nums text-emerald-700">
            {formatCurrency(totals.paid)}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-sm text-muted-foreground">
            {t("totalOutstanding")}
          </p>
          <p className="mt-3 text-2xl font-bold tabular-nums text-amber-700">
            {formatCurrency(totals.outstanding)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-semibold">{t("assignmentsTitle")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("assignmentsDescription")}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder={t("searchPlaceholder")}
                className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary sm:w-64"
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
              <option value="pending">{t("status.pending")}</option>
              <option value="partially_paid">
                {t("status.partially_paid")}
              </option>
              <option value="paid">{t("status.paid")}</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="px-4 py-16 text-center text-sm text-muted-foreground">
            {t("loading")}
          </div>
        ) : visibleRows.length === 0 ? (
          <div className="px-4 py-16 text-center">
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
                      {t("employee")}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {t("event")}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {t("position")}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t("compensation")}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t("paid")}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t("outstanding")}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {t("statusLabel")}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t("actions")}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {visibleRows.map((row) => (
                    <tr
                      key={row.assignment.id}
                      className="border-b last:border-0"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium">
                          {row.employee?.name ?? t("unknownEmployee")}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {row.employee
                            ? t(`employmentType.${row.employee.employment_type}`)
                            : "—"}
                        </p>
                      </td>

                      <td className="px-4 py-3">
                        <p className="font-medium">
                          {row.event?.name ?? t("unknownEvent")}
                        </p>
                        {row.event && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatDate(row.event.starts_at)}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {row.assignment.position}
                      </td>

                      <td className="px-4 py-3 text-right font-medium tabular-nums">
                        {formatCurrency(row.balance.compensation_due)}
                      </td>

                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(row.balance.total_paid)}
                      </td>

                      <td className="px-4 py-3 text-right font-medium tabular-nums">
                        {formatCurrency(row.balance.outstanding)}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClass[row.balance.status]}`}
                        >
                          {t(`status.${row.balance.status}`)}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => void openHistory(row)}
                            title={t("paymentHistory")}
                            className="inline-flex size-9 items-center justify-center rounded-md border transition hover:bg-muted"
                          >
                            <History className="size-4" />
                          </button>

                          {Number(row.balance.outstanding) > 0 && (
                            <button
                              type="button"
                              onClick={() => openPaymentModal(row)}
                              className="rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition hover:opacity-90"
                            >
                              {t("registerPayment")}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                {t("results", { count: filteredRows.length })}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  disabled={currentPage === 1}
                  className="inline-flex size-9 items-center justify-center rounded-md border disabled:opacity-40"
                >
                  <ChevronLeft className="size-4" />
                </button>

                <span className="text-sm tabular-nums">
                  {currentPage} / {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1),
                    )
                  }
                  disabled={currentPage === totalPages}
                  className="inline-flex size-9 items-center justify-center rounded-md border disabled:opacity-40"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {selectedAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl border bg-card shadow-xl">
            <div className="flex items-start justify-between border-b p-5">
              <div>
                <h3 className="font-semibold">{t("paymentModalTitle")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {selectedAssignment.employee?.name} ·{" "}
                  {selectedAssignment.event?.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAssignment(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">
                  {t("remainingBalance")}
                </p>
                <p className="mt-1 text-xl font-bold tabular-nums">
                  {formatCurrency(selectedAssignment.balance.outstanding)}
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t("paymentAmount")}
                </label>
                <input
                  type="number"
                  min="0.01"
                  max={selectedAssignment.balance.outstanding}
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(event) =>
                    setPaymentForm((current) => ({
                      ...current,
                      amount: event.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t("paymentDate")}
                </label>
                <input
                  type="datetime-local"
                  value={paymentForm.paid_at}
                  onChange={(event) =>
                    setPaymentForm((current) => ({
                      ...current,
                      paid_at: event.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t("paymentMethod")}
                </label>
                <select
                  value={paymentForm.method}
                  onChange={(event) =>
                    setPaymentForm((current) => ({
                      ...current,
                      method: event.target.value as PaymentForm["method"],
                    }))
                  }
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary"
                >
                  <option value="bank_transfer">
                    {t("methods.bank_transfer")}
                  </option>
                  <option value="cash">{t("methods.cash")}</option>
                  <option value="card">{t("methods.card")}</option>
                  <option value="other">{t("methods.other")}</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {t("notes")}
                </label>
                <textarea
                  rows={3}
                  value={paymentForm.notes}
                  onChange={(event) =>
                    setPaymentForm((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              {formError && (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {formError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t p-5">
              <button
                type="button"
                onClick={() => setSelectedAssignment(null)}
                disabled={isSaving}
                className="h-10 rounded-md border px-4 text-sm font-medium hover:bg-muted"
              >
                {t("cancel")}
              </button>

              <button
                type="button"
                onClick={() => void submitPayment()}
                disabled={isSaving}
                className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
              >
                {isSaving ? t("saving") : t("confirmPayment")}
              </button>
            </div>
          </div>
        </div>
      )}

      {historyAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-xl border bg-card shadow-xl">
            <div className="flex items-start justify-between border-b p-5">
              <div>
                <h3 className="font-semibold">{t("historyTitle")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {historyAssignment.employee?.name} ·{" "}
                  {historyAssignment.event?.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setHistoryAssignment(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-5">
              {isHistoryLoading ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {t("loading")}
                </p>
              ) : paymentHistory.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {t("noPayments")}
                </p>
              ) : (
                <div className="space-y-3">
                  {paymentHistory.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
                    >
                      <div>
                        <p className="font-medium">
                          {formatDateTime(payment.paid_at)}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t(`methods.${payment.method}`)}
                        </p>
                        {payment.notes && (
                          <p className="mt-2 text-sm text-muted-foreground">
                            {payment.notes}
                          </p>
                        )}
                      </div>

                      <p className="font-semibold tabular-nums">
                        {formatCurrency(payment.amount)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end border-t p-5">
              <button
                type="button"
                onClick={() => setHistoryAssignment(null)}
                className="h-10 rounded-md border px-4 text-sm font-medium hover:bg-muted"
              >
                {t("close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
