
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  ExternalLink,
  Loader2,
  MapPin,
  RefreshCw,
  Users,
  Wallet,
  BriefcaseBusiness,
  Receipt,
  UserRound,
  CheckCircle2,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import { apiRequest, ApiError } from "@/lib/api/client";
import { Link } from "@/i18n/navigation";
import { PaymentScheduleForm } from "@/components/finances/payment-schedule-form";
import { PaymentRegistrationForm } from "@/components/finances/payment-registration-form";

type EventStatus =
  | "draft"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled";

type Event = {
  id: string;
  client_id: string;
  name: string;
  starts_at: string;
  ends_at: string;
  guest_count: number;
  status: EventStatus;
  address_line: string | null;
  address_line_2: string | null;
  postal_code: string | null;
  city: string | null;
  province: string | null;
  country: string;
  notes: string | null;
};

type Client = {
  id: string;
  name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
};

type Employee = {
  id: string;
  name: string;
  position: string | null;
  employment_type: "employee" | "freelancer";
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
};

type FinancialSummary = {
  event_id: string;
  contracted_revenue: string | null;
  additional_revenue: string;
  discount_amount: string;
  final_revenue: string | null;
  realized_labor_cost: string;
  estimated_labor_cost: string;
  operational_expenses: string;
  total_realized_cost: string;
  total_estimated_cost: string;
  realized_operating_result: string | null;
  estimated_operating_result: string | null;
  additional_adjustments: FinancialAdjustment[];
  discount_adjustments: FinancialAdjustment[];
};

type Payment = {
  id: string;
  installment_id: string;
  amount: string;
  received_at: string;
  method: "cash" | "card" | "bank_transfer" | "other";
  external_reference: string | null;
  notes: string | null;
};

type Installment = {
  id: string;
  installment_number: number;
  installment_type: "percentage" | "fixed";
  amount: string;
  percentage: string | null;
  due_date: string;
  status: "pending" | "partially_paid" | "paid" | "cancelled";
};

type PaymentSchedule = {
  id: string;
  total_amount: string;
  currency: string;
  status: "active" | "cancelled";
  installments: Installment[];
};

type Expense = {
  id: string;
  category: string;
  description: string;
  amount: string;
  incurred_at: string;
  supplier_name: string | null;
};

type Quote = {
  id: string;
  client_id: string;
  event_id: string | null;
  quote_number: string;
  title: string;
  description: string | null;
  status: "draft" | "sent" | "accepted" | "rejected" | "expired" | "cancelled";
  valid_until: string | null;
  subtotal: string | number;
  discount_amount: string | number;
  tax_amount: string | number;
  total_amount: string | number;
  notes: string | null;
  terms: string | null;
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

type FinancialAdjustment = {
  id: string;
  adjustment_type: "additional" | "discount";
  amount: string;
  reason: string;
  created_at: string;
};

type ListResponse<T> = {
  items: T[];
  total: number;
  offset: number;
  limit: number;
};

const STATUS_STYLES: Record<EventStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  confirmed: "bg-blue-500/10 text-blue-700",
  in_progress: "bg-amber-500/10 text-amber-700",
  completed: "bg-green-500/10 text-green-700",
  cancelled: "bg-destructive/10 text-destructive",
};

async function optionalRequest<T>(
  path: string,
): Promise<T | null> {
  try {
    return await apiRequest<T>(path);
  } catch {
    return null;
  }
}

export default function EventDetailsPage() {
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;

  const t = useTranslations("EventDetails");
  const locale = useLocale();

  const [event, setEvent] = useState<Event | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [employees, setEmployees] = useState<Employee[] | null>(null);
  const [assignments, setAssignments] = useState<Assignment[] | null>(null);
  const [financial, setFinancial] = useState<FinancialSummary | null>(null);
  const [schedule, setSchedule] = useState<PaymentSchedule | null>(null);
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [expenses, setExpenses] = useState<Expense[] | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const fetchDetails = useCallback(async () => {
    const eventData = await apiRequest<Event>(
      `events/${eventId}`,
    );

    const [
      clientData,
      employeeData,
      assignmentData,
      financialData,
      scheduleData,
      paymentData,
      expenseData,
      quoteData,
    ] = await Promise.all([
      optionalRequest<Client>(
        `clients/${eventData.client_id}`,
      ),
      optionalRequest<ListResponse<Employee>>(
        "employees/?offset=0&limit=100&status=all",
      ),
      optionalRequest<ListResponse<Assignment>>(
        `event-staff-assignments/?event_id=${eventId}&offset=0&limit=100`,
      ),
      optionalRequest<FinancialSummary>(
        `events/${eventId}/financial-summary`,
      ),
      optionalRequest<PaymentSchedule>(
        `payments/events/${eventId}/schedule`,
      ),
      optionalRequest<Payment[]>(
        `payments/events/${eventId}`,
      ),
      optionalRequest<Expense[]>(
        `expenses/events/${eventId}`,
      ),
      optionalRequest<ListResponse<Quote>>(
        `quotes/?event_id=${eventId}&offset=0&limit=100`,
      ),
    ]);

    const linkedQuotes = quoteData?.items ?? [];

    return {
      event: eventData,
      client: clientData,
      employees: employeeData?.items ?? null,
      assignments: assignmentData?.items ?? null,
      financial: financialData,
      schedule: scheduleData,
      payments: paymentData,
      expenses: expenseData,
      quote:
        linkedQuotes.find((item) => item.status === "accepted") ??
        linkedQuotes[0] ??
        null,
    };
  }, [eventId]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialDetails() {
      try {
        const data = await fetchDetails();

        if (!cancelled) {
          setEvent(data.event);
          setClient(data.client);
          setEmployees(data.employees);
          setAssignments(data.assignments);
          setFinancial(data.financial);
          setSchedule(data.schedule);
          setPayments(data.payments);
          setExpenses(data.expenses);
          setQuote(data.quote);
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
  }, [fetchDetails, reloadKey, t]);

  function formatDate(value: string) {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Europe/Madrid",
    }).format(new Date(value));
  }

  function formatDateOnly(value: string) {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeZone: "Europe/Madrid",
    }).format(new Date(`${value}T12:00:00`));
  }

  function formatMoney(
    value: string | number | null,
    currency = schedule?.currency ?? "EUR",
  ) {
    if (value === null || value === undefined) return "—";

    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
    }).format(Number(value));
  }

  function formatNumber(value: string | number | null) {
    if (value === null || value === undefined) return "—";

    return new Intl.NumberFormat(locale, {
      maximumFractionDigits: 2,
    }).format(Number(value));
  }

  function getEmployeeName(employeeId: string) {
    return (
      employees?.find((employee) => employee.id === employeeId)?.name ??
      `${employeeId.slice(0, 8)}…`
    );
  }

  function getAddress() {
    if (!event) return "";

    return [
      event.address_line,
      event.address_line_2,
      event.postal_code,
      event.city,
      event.province,
      event.country,
    ]
      .filter(Boolean)
      .join(", ");
  }

  const mapsUrl = getAddress()
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(getAddress())}`
    : null;

  const paidTotal =
    payments?.reduce(
      (total, payment) => total + Number(payment.amount),
      0,
    ) ?? 0;

  const employeeMap = new Map(
    employees?.map((employee) => [employee.id, employee]) ?? [],
  );

  const financialAssignments =
    (assignments ?? []).filter(
        (assignment) =>
        assignment.status === "completed" ||
        assignment.status === "assigned" ||
        assignment.status === "confirmed",
    );
    
    const expenseTotalsByCategory = (expenses ?? []).reduce<
    Record<string, number>
    >((totals, expense) => {
    totals[expense.category] =
        (totals[expense.category] ?? 0) + Number(expense.amount);
    
    return totals;
    }, {});
    
    const sortedExpenseCategories = Object.entries(
    expenseTotalsByCategory,
  ).sort((a, b) => b[1] - a[1]);

  return (
    <AppShell>
      <div className="mb-6">
        <Link
          href="/events"
          className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          {t("backToEvents")}
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">
              CaterFlow / {t("section")}
            </p>

            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              {event?.name ?? t("title")}
            </h2>

            {event && (
              <p className="mt-1 text-sm text-muted-foreground">
                {t("eventId", { id: event.id.slice(0, 8) })}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              setReloadKey((value) => value + 1);
            }}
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

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-md bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {isLoading && !event ? (
        <div className="flex min-h-64 items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="size-5 animate-spin" />
          {t("loading")}
        </div>
      ) : event ? (
        <div className="space-y-6">
          {/* Event overview */}
          <section className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold">{t("overview")}</h3>

              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[event.status]}`}
              >
                {t(`status.${event.status}`)}
              </span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarDays className="size-4" />
                  {t("start")}
                </div>
                <p className="font-medium">{formatDate(event.starts_at)}</p>
              </div>

              <div>
                <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock3 className="size-4" />
                  {t("end")}
                </div>
                <p className="font-medium">{formatDate(event.ends_at)}</p>
              </div>

              <div>
                <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="size-4" />
                  {t("guests")}
                </div>
                <p className="font-medium">
                  {formatNumber(event.guest_count)}
                </p>
              </div>

              <div>
                <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="size-4" />
                  {t("location")}
                </div>
                <p className="font-medium">
                  {event.city || event.province || "—"}
                </p>
              </div>
            </div>

            {getAddress() && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className="text-sm text-muted-foreground">
                  {getAddress()}
                </p>

                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                  >
                    {t("openMaps")}
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
              </div>
            )}

            {event.notes && (
              <div className="mt-5 border-t pt-4">
                <p className="mb-1 text-sm font-medium">{t("notes")}</p>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {event.notes}
                </p>
              </div>
            )}
          </section>

          {/* Client */}
          <section className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <UserRound className="size-5 text-primary" />
              <h3 className="font-semibold">{t("client")}</h3>
            </div>

            {client ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">{t("clientName")}</p>
                  <p className="mt-1 font-medium">{client.name}</p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">{t("contactPerson")}</p>
                  <p className="mt-1 font-medium">
                    {client.contact_person || "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">{t("email")}</p>
                  <p className="mt-1 font-medium">
                    {client.email || "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">{t("phone")}</p>
                  <p className="mt-1 font-medium">
                    {client.phone || "—"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("unavailable")}
              </p>
            )}
          </section>


            {/* Accepted quote */}
            <section className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                <h3 className="font-semibold">{t("quote")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                    {quote ? `${quote.quote_number} · ${quote.title}` : t("noQuote")}
                </p>
                </div>

                {quote && (
                <Link
                    href={`/quotes/${quote.id}`}
                    className="text-sm font-medium text-primary hover:underline"
                >
                    {t("viewQuote")}
                </Link>
                )}
            </div>

            {!quote ? (
                <p className="text-sm text-muted-foreground">{t("noQuote")}</p>
            ) : (
                <>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="border-b text-muted-foreground">
                        <th className="px-3 py-3 font-medium">{t("quoteItem")}</th>
                        <th className="px-3 py-3 text-right font-medium">{t("quoteQuantity")}</th>
                        <th className="px-3 py-3 text-right font-medium">{t("quoteUnitPrice")}</th>
                        <th className="px-3 py-3 text-right font-medium">{t("quoteItemTotal")}</th>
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
                                {formatNumber(item.quantity)}
                                {item.unit ? ` ${item.unit}` : ""}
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

                <div className="ml-auto mt-5 max-w-sm space-y-2 border-t pt-4 text-sm">
                    <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">{t("quoteSubtotal")}</span>
                    <span>{formatMoney(quote.subtotal)}</span>
                    </div>

                    <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">{t("quoteDiscount")}</span>
                    <span>{formatMoney(quote.discount_amount)}</span>
                    </div>

                    <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">{t("quoteTax")}</span>
                    <span>{formatMoney(quote.tax_amount)}</span>
                    </div>

                    <div className="flex justify-between gap-4 border-t pt-3 text-base font-semibold">
                    <span>{t("quoteTotal")}</span>
                    <span>{formatMoney(quote.total_amount)}</span>
                    </div>
                </div>

                {quote.notes && (
                    <div className="mt-5 border-t pt-4">
                    <p className="mb-1 text-sm font-medium">{t("quoteNotes")}</p>
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                        {quote.notes}
                    </p>
                    </div>
                )}

                {quote.terms && (
                    <div className="mt-4">
                    <p className="mb-1 text-sm font-medium">{t("quoteTerms")}</p>
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                        {quote.terms}
                    </p>
                    </div>
                )}
                </>
            )}
            </section>


          {/* Staff */}
          <section className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <BriefcaseBusiness className="size-5 text-primary" />
              <h3 className="font-semibold">{t("staff")}</h3>
              <span className="ml-auto text-sm text-muted-foreground">
                {assignments?.length ?? "—"}
              </span>
            </div>

            {assignments === null ? (
              <p className="text-sm text-muted-foreground">
                {t("unavailable")}
              </p>
            ) : assignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("noStaff")}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-3 py-3 font-medium">{t("employee")}</th>
                      <th className="px-3 py-3 font-medium">{t("position")}</th>
                      <th className="px-3 py-3 font-medium">{t("assignmentStatus")}</th>
                      <th className="px-3 py-3 text-right font-medium">{t("plannedHours")}</th>
                      <th className="px-3 py-3 text-right font-medium">{t("compensation")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignments.map((assignment) => {
                      const employee = employeeMap.get(assignment.employee_id);

                      return (
                        <tr key={assignment.id} className="border-b last:border-0">
                          <td className="px-3 py-3">
                            <p className="font-medium">
                              {employee?.name ?? getEmployeeName(assignment.employee_id)}
                            </p>
                            {employee?.employment_type && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                {t(`employment.${employee.employment_type}`)}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-3">{assignment.position}</td>
                          <td className="px-3 py-3">
                            {t(`assignmentStatuses.${assignment.status}`)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums">
                            {formatNumber(assignment.actual_hours ?? assignment.planned_hours)}
                            {assignment.actual_hours !== null && (
                              <p className="text-xs text-muted-foreground">
                                {t("actual")}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums">
                            {formatMoney(
                              assignment.actual_compensation ??
                                assignment.planned_compensation,
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Financial summary */}
          <section className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-2">
              <Wallet className="size-5 text-primary" />
              <h3 className="font-semibold">{t("financialSummary")}</h3>
            </div>

            
            {financial ? (
            <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg bg-muted/50 p-4">
                    <p className="text-sm text-muted-foreground">
                    {t("finalRevenue")}
                    </p>
                    <p className="mt-2 text-xl font-semibold tabular-nums">
                    {formatMoney(financial.final_revenue)}
                    </p>
                </div>

                <div className="rounded-lg bg-muted/50 p-4">
                    <p className="text-sm text-muted-foreground">
                    {t("received")}
                    </p>
                    <p className="mt-2 text-xl font-semibold tabular-nums">
                    {formatMoney(paidTotal)}
                    </p>
                </div>

                <div className="rounded-lg bg-muted/50 p-4">
                    <p className="text-sm text-muted-foreground">
                    {t("realizedCosts")}
                    </p>
                    <p className="mt-2 text-xl font-semibold tabular-nums">
                    {formatMoney(financial.total_realized_cost)}
                    </p>
                </div>

                <div className="rounded-lg bg-muted/50 p-4">
                    <p className="text-sm text-muted-foreground">
                    {t("operatingResult")}
                    </p>
                    <p className="mt-2 text-xl font-semibold tabular-nums">
                    {formatMoney(financial.realized_operating_result)}
                    </p>
                </div>
                </div>

                {/* Revenue breakdown */}
                <div className="mt-6 border-t pt-5">
                <h4 className="mb-3 text-sm font-semibold">
                    {t("revenueBreakdown")}
                </h4>

                <div className="space-y-3 text-sm">
                    <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">
                        {t("contractedRevenue")}
                    </span>
                    <span className="font-medium tabular-nums">
                        {formatMoney(financial.contracted_revenue)}
                    </span>
                    </div>

                    {quote && Number(quote.discount_amount) > 0 && (
                    <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">
                        {t("quoteDiscountIncluded")}
                        </span>
                        <span className="font-medium tabular-nums">
                        {formatMoney(quote.discount_amount)}
                        </span>
                    </div>
                    )}

                    {financial.additional_adjustments.map((adjustment) => (
                    <div
                        key={adjustment.id}
                        className="flex justify-between gap-4"
                    >
                        <span className="text-muted-foreground">
                        {t("additionalRevenue")}: {adjustment.reason}
                        </span>
                        <span className="font-medium tabular-nums">
                        +{formatMoney(adjustment.amount)}
                        </span>
                    </div>
                    ))}

                    {financial.discount_adjustments.map((adjustment) => (
                    <div
                        key={adjustment.id}
                        className="flex justify-between gap-4"
                    >
                        <span className="text-muted-foreground">
                        {t("discount")}: {adjustment.reason}
                        </span>
                        <span className="font-medium tabular-nums">
                        -{formatMoney(adjustment.amount)}
                        </span>
                    </div>
                    ))}

                    <div className="flex justify-between gap-4 border-t pt-3 font-semibold">
                    <span>{t("finalRevenue")}</span>
                    <span className="tabular-nums">
                        {formatMoney(financial.final_revenue)}
                    </span>
                    </div>
                </div>
                </div>

                {/* Staff costs */}
                <div className="mt-6 border-t pt-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                    <h4 className="text-sm font-semibold">
                    {t("staffCostsBreakdown")}
                    </h4>
                    <span className="text-sm font-semibold tabular-nums">
                    {formatMoney(
                        Number(financial.realized_labor_cost) +
                        Number(financial.estimated_labor_cost),
                    )}
                    </span>
                </div>

                {financialAssignments.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                    {t("noStaff")}
                    </p>
                ) : (
                    <div className="space-y-3">
                    {financialAssignments.map((assignment) => {
                        const isCompleted = assignment.status === "completed";
                        const compensation = isCompleted
                        ? assignment.actual_compensation ?? "0"
                        : assignment.planned_compensation;

                        return (
                        <div
                            key={assignment.id}
                            className="flex flex-wrap items-center justify-between gap-3 text-sm"
                        >
                            <div>
                            <p className="font-medium">
                                {getEmployeeName(assignment.employee_id)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {assignment.position} ·{" "}
                                {t(
                                isCompleted
                                    ? "realizedCost"
                                    : "estimatedCost",
                                )}
                            </p>
                            </div>

                            <span className="font-medium tabular-nums">
                            {formatMoney(compensation)}
                            </span>
                        </div>
                        );
                    })}
                    </div>
                )}

                <div className="mt-4 space-y-2 border-t pt-3 text-sm">
                    <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">
                        {t("realizedLaborCost")}
                    </span>
                    <span className="tabular-nums">
                        {formatMoney(financial.realized_labor_cost)}
                    </span>
                    </div>
                    <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">
                        {t("estimatedLaborCost")}
                    </span>
                    <span className="tabular-nums">
                        {formatMoney(financial.estimated_labor_cost)}
                    </span>
                    </div>
                </div>
                </div>

                {/* Operational expenses by category */}
                <div className="mt-6 border-t pt-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                    <h4 className="text-sm font-semibold">
                    {t("expensesByCategory")}
                    </h4>
                    <span className="font-semibold tabular-nums">
                    {formatMoney(financial.operational_expenses)}
                    </span>
                </div>

                {sortedExpenseCategories.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                    {t("noExpenses")}
                    </p>
                ) : (
                    <div className="space-y-3">
                    {sortedExpenseCategories.map(([category, amount]) => (
                        <div
                        key={category}
                        className="flex justify-between gap-4 text-sm"
                        >
                        <span className="text-muted-foreground">
                            {t(`expenseCategories.${category}`)}
                        </span>
                        <span className="font-medium tabular-nums">
                            {formatMoney(amount)}
                        </span>
                        </div>
                    ))}
                    </div>
                )}
                </div>

                {/* Financial result */}
                <div className="mt-6 grid gap-3 border-t pt-5 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                    <p className="text-xs text-muted-foreground">
                    {t("totalRealizedCosts")}
                    </p>
                    <p className="mt-1 font-medium">
                    {formatMoney(financial.total_realized_cost)}
                    </p>
                </div>

                <div>
                    <p className="text-xs text-muted-foreground">
                    {t("totalEstimatedCosts")}
                    </p>
                    <p className="mt-1 font-medium">
                    {formatMoney(financial.total_estimated_cost)}
                    </p>
                </div>

                <div>
                    <p className="text-xs text-muted-foreground">
                    {t("estimatedResult")}
                    </p>
                    <p className="mt-1 font-medium">
                    {formatMoney(financial.estimated_operating_result)}
                    </p>
                </div>
                </div>
            </>
            ) : (
            <p className="text-sm text-muted-foreground">
                {t("unavailable")}
            </p>
            )}

          </section>

          {/* Payment schedule */}
          <section className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Wallet className="size-5 text-primary" />
              <h3 className="font-semibold">{t("paymentSchedule")}</h3>
            </div>

            {schedule ? (
              <>
                <div className="mb-4 flex flex-wrap justify-between gap-2">
                  <p className="text-sm text-muted-foreground">
                    {t("scheduleTotal")}
                  </p>
                  <p className="font-semibold">
                    {formatMoney(schedule.total_amount, schedule.currency)}
                  </p>
                </div>

                {schedule.installments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {t("noInstallments")}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b text-muted-foreground">
                            <th className="px-3 py-3 font-medium">{t("installment")}</th>
                            <th className="px-3 py-3 font-medium">{t("dueDate")}</th>
                            <th className="px-3 py-3 font-medium">{t("installmentStatus")}</th>
                            <th className="px-3 py-3 text-right font-medium">{t("amount")}</th>
                            <th className="px-3 py-3 text-right font-medium">{t("actions")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {schedule.installments.map((installment) => {
                            const installmentPaid = (payments ?? [])
                                .filter((payment) => payment.installment_id === installment.id)
                                .reduce((total, payment) => total + Number(payment.amount), 0);

                            const outstandingAmount = Math.max(
                                0,
                                Number(installment.amount) - installmentPaid,
                            );

                            return (
                                <tr key={installment.id} className="border-b last:border-0">
                                    <td className="px-3 py-3">
                                        {t("installmentNumber", {
                                        number: installment.installment_number,
                                        })}
                                    </td>

                                    <td className="px-3 py-3">
                                        {formatDateOnly(installment.due_date)}
                                    </td>

                                    <td className="px-3 py-3">
                                        {t(`installmentStatuses.${installment.status}`)}
                                    </td>

                                    <td className="px-3 py-3 text-right font-medium tabular-nums">
                                        {formatMoney(installment.amount, schedule.currency)}
                                    </td>

                                    <td className="px-3 py-3 text-right">
                                        {installment.status !== "cancelled" &&
                                        installment.status !== "paid" && (
                                            <PaymentRegistrationForm
                                                installmentId={installment.id}
                                                outstandingAmount={outstandingAmount}
                                                currency={schedule.currency}
                                                onCreated={() => setReloadKey((value) => value + 1)}
                                            />
                                        )}
                                        {installment.status === "paid" &&
                                            <div className="flex justify-end gap-2" >
                                                <CheckCircle2/>
                                                <span>{t("installmentStatuses.paid")}</span>
                                            </div>
                                        }
                                    </td>
                                </tr>
                            );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : quote?.status === "accepted" ? (
            <PaymentScheduleForm
                eventId={event.id}
                quoteId={quote.id}
                quoteTotal={quote.total_amount}
                quoteTerms={quote.terms}
                onCreated={() => setReloadKey((value) => value + 1)}
            />
            ) : (
            <p className="text-sm text-muted-foreground">
                {t("noPaymentSchedule")}
            </p>
            )}
          </section>

          {/* Payments */}
          <section className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Receipt className="size-5 text-primary" />
              <h3 className="font-semibold">{t("payments")}</h3>
              <span className="ml-auto text-sm text-muted-foreground">
                {payments?.length ?? "—"}
              </span>
            </div>

            {payments === null ? (
              <p className="text-sm text-muted-foreground">
                {t("unavailable")}
              </p>
            ) : payments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("noPayments")}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-3 py-3 font-medium">{t("paymentDate")}</th>
                      <th className="px-3 py-3 font-medium">{t("paymentMethod")}</th>
                      <th className="px-3 py-3 font-medium">{t("reference")}</th>
                      <th className="px-3 py-3 text-right font-medium">{t("amount")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => (
                      <tr key={payment.id} className="border-b last:border-0">
                        <td className="px-3 py-3">
                          {formatDate(payment.received_at)}
                        </td>
                        <td className="px-3 py-3">
                          {t(`paymentMethods.${payment.method}`)}
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">
                          {payment.external_reference || "—"}
                        </td>
                        <td className="px-3 py-3 text-right font-medium tabular-nums">
                          {formatMoney(payment.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Expenses */}
          <section className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Receipt className="size-5 text-primary" />
              <h3 className="font-semibold">{t("expenses")}</h3>
              <span className="ml-auto text-sm text-muted-foreground">
                {expenses?.length ?? "—"}
              </span>
            </div>

            {expenses === null ? (
              <p className="text-sm text-muted-foreground">
                {t("unavailable")}
              </p>
            ) : expenses.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("noExpenses")}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-3 py-3 font-medium">{t("expenseDescription")}</th>
                      <th className="px-3 py-3 font-medium">{t("category")}</th>
                      <th className="px-3 py-3 font-medium">{t("expenseDate")}</th>
                      <th className="px-3 py-3 font-medium">{t("supplier")}</th>
                      <th className="px-3 py-3 text-right font-medium">{t("amount")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.map((expense) => (
                      <tr key={expense.id} className="border-b last:border-0">
                        <td className="px-3 py-3 font-medium">
                          {expense.description}
                        </td>
                        <td className="px-3 py-3">
                          {t(`expenseCategories.${expense.category}`)}
                        </td>
                        <td className="px-3 py-3">
                          {formatDateOnly(expense.incurred_at)}
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">
                          {expense.supplier_name || "—"}
                        </td>
                        <td className="px-3 py-3 text-right font-medium tabular-nums">
                          {formatMoney(expense.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
