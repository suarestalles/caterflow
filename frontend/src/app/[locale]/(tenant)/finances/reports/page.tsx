
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChartColumnIncreasing,
  ChartPie,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import { apiRequest, ApiError } from "@/lib/api/client";

type FinancialReportSummary = {
  contracted_revenue: string;
  additional_revenue: string;
  discount_amount: string;
  adjusted_revenue: string;
  received_gross: string;
  refunded_amount: string;
  received_net: string;
  expenses_total: string;
  expenses_paid: string;
  staff_cost_total: string;
  staff_cost_estimated: string;
  staff_paid: string;
  realized_result: string;
  projected_result: string;
};

type ExpenseCategory = {
  category: string;
  amount: string;
  count: number;
};

type MonthlyComparison = {
  month: string;
  contracted_revenue: string;
  additional_revenue: string;
  discount_amount: string;
  adjusted_revenue: string;
  received_net: string;
  expenses_total: string;
  expenses_paid: string;
  staff_cost_total: string;
  staff_cost_estimated: string;
  staff_paid: string;
  realized_result: string;
  projected_result: string;
};

type FinancialReport = {
  start_date: string;
  end_date: string;
  summary: FinancialReportSummary;
  expenses_by_category: ExpenseCategory[];
  monthly_comparison: MonthlyComparison[];
};

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getMonthStart() {
  const today = new Date();
  return localDateString(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
}

function getToday() {
  return localDateString(new Date());
}

function formatCategory(category: string) {
  return category
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function FinancialReportsPage() {
  const t = useTranslations("Finance");
  const locale = useLocale();

  const [startDate, setStartDate] = useState(getMonthStart);
  const [endDate, setEndDate] = useState(getToday);
  const [report, setReport] = useState<FinancialReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const formatCurrency = useCallback(
    (value: string | number) =>
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "EUR",
      }).format(Number(value)),
    [locale],
  );

  const formatMonth = useCallback(
    (value: string) => {
      const [year, month] = value.slice(0, 7).split("-").map(Number);

      return new Intl.DateTimeFormat(locale, {
        month: "long",
        year: "numeric",
      }).format(new Date(year, month - 1, 1));
    },
    [locale],
  );

  const fetchReport = useCallback(async () => {
    if (!startDate || !endDate) return null;

    if (startDate > endDate) {
      throw new Error(t("reports.invalidPeriod"));
    }

    const query = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
    });

    return apiRequest<FinancialReport>(
      `finance/reports?${query.toString()}`,
    );
  }, [startDate, endDate, t]);

  const loadReport = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await fetchReport();

      if (response) {
        setReport(response);
      }
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : t("loadError"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchReport, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialReport() {
      try {
        const response = await fetchReport();

        if (!cancelled && response) {
          setReport(response);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError || err instanceof Error
              ? err.message
              : t("loadError"),
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialReport();

    return () => {
      cancelled = true;
    };
  }, [fetchReport, t]);

  const maxCategoryAmount = useMemo(() => {
    if (!report?.expenses_by_category.length) return 0;

    return Math.max(
      ...report.expenses_by_category.map((item) => Number(item.amount)),
    );
  }, [report]);

  const summary = report?.summary;

  return (
    <AppShell>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">
            CaterFlow / {t("section")}
          </p>

          <h2 className="mt-2 text-2xl font-bold tracking-tight">
            {t("reports.title")}
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {t("reports.description")}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadReport()}
          disabled={isLoading}
          className="flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw
            className={`size-4 ${isLoading ? "animate-spin" : ""}`}
          />
          {t("refresh")}
        </button>
      </div>

      <section className="mb-6 rounded-xl border bg-card p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays className="size-5 text-primary" />
          <h3 className="font-semibold">
            {t("reports.period")}
          </h3>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="report-start-date"
              className="text-sm font-medium text-muted-foreground"
            >
              {t("reports.startDate")}
            </label>
            <input
              id="report-start-date"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="report-end-date"
              className="text-sm font-medium text-muted-foreground"
            >
              {t("reports.endDate")}
            </label>
            <input
              id="report-end-date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
              className="h-10 rounded-md border bg-background px-3 text-sm"
            />
          </div>

          <button
            type="button"
            onClick={() => void loadReport()}
            disabled={isLoading || !startDate || !endDate}
            className="h-10 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
          >
            {t("reports.applyFilters")}
          </button>
        </div>
      </section>


      <section className="mb-6 rounded-xl border border-primary/20 bg-primary/5 p-4">
        <div className="flex items-start gap-3">
            <CalendarDays className="mt-0.5 size-5 shrink-0 text-primary" />
    
            <div>
            <h3 className="text-sm font-semibold">
                {t("reports.dateCriteriaTitle")}
            </h3>
    
            <p className="mt-1 text-sm text-muted-foreground">
                {t("reports.dateCriteriaDescription")}
            </p>
    
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                <li>
                <strong className="text-foreground">
                    {t("reports.realizedDateCriteriaLabel")}
                </strong>{" "}
                {t("reports.realizedDateCriteria")}
                </li>
    
                <li>
                <strong className="text-foreground">
                    {t("reports.projectedDateCriteriaLabel")}
                </strong>{" "}
                {t("reports.projectedDateCriteria")}
                </li>
    
                <li>
                <strong className="text-foreground">
                    {t("reports.expenseDateCriteriaLabel")}
                </strong>{" "}
                {t("reports.expenseDateCriteria")}
                </li>
            </ul>
            </div>
        </div>
      </section>


      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadReport()}
            className="font-semibold underline underline-offset-4"
          >
            {t("retry")}
          </button>
        </div>
      )}

      {isLoading && !report ? (
        <div className="rounded-xl border bg-card px-4 py-16 text-center text-sm text-muted-foreground">
          {t("loading")}
        </div>
      ) : report && summary ? (
        <>
          <section>
            <div className="mb-4">
              <h3 className="font-semibold">
                {t("reports.financialSummary")}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("reports.financialSummaryDescription")}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard
                label={t("adjustedRevenue")}
                value={formatCurrency(summary.adjusted_revenue)}
                icon={TrendingUp}
              />
              <SummaryCard
                label={t("reports.netReceived")}
                value={formatCurrency(summary.received_net)}
                icon={Wallet}
              />
              <SummaryCard
                label={t("reports.totalExpenses")}
                value={formatCurrency(summary.expenses_total)}
                icon={TrendingDown}
              />
              <SummaryCard
                label={t("reports.staffCosts")}
                value={formatCurrency(
                  Number(summary.staff_cost_total) +
                    Number(summary.staff_cost_estimated),
                )}
                icon={ChartColumnIncreasing}
              />
            </div>
          </section>

          <section className="mt-6 grid gap-6 xl:grid-cols-2">
            <article className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="mb-5">
                <h3 className="font-semibold">
                  {t("reports.realizedResult")}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("reports.realizedResultDescription")}
                </p>
              </div>

              <p className="text-3xl font-bold tracking-tight">
                {formatCurrency(summary.realized_result)}
              </p>

              <div className="mt-5 space-y-3">
                <MetricRow
                  label={t("reports.netReceived")}
                  value={formatCurrency(summary.received_net)}
                />
                <MetricRow
                  label={t("expensesPaid")}
                  value={formatCurrency(summary.expenses_paid)}
                />
                <MetricRow
                  label={t("staffPaid")}
                  value={formatCurrency(summary.staff_paid)}
                />
              </div>
            </article>

            <article className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="mb-5">
                <h3 className="font-semibold">
                  {t("reports.projectedResult")}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("reports.projectedResultDescription")}
                </p>
              </div>

              <p className="text-3xl font-bold tracking-tight">
                {formatCurrency(summary.projected_result)}
              </p>

              <div className="mt-5 space-y-3">
                <MetricRow
                  label={t("adjustedRevenue")}
                  value={formatCurrency(summary.adjusted_revenue)}
                />
                <MetricRow
                  label={t("reports.totalExpenses")}
                  value={formatCurrency(summary.expenses_total)}
                />
                <MetricRow
                  label={t("reports.actualStaffCosts")}
                  value={formatCurrency(summary.staff_cost_total)}
                />
                <MetricRow
                  label={t("reports.estimatedStaffCosts")}
                  value={formatCurrency(summary.staff_cost_estimated)}
                />
              </div>
            </article>
          </section>

          <section className="mt-6 rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-2">
              <ChartPie className="size-5 text-primary" />
              <div>
                <h3 className="font-semibold">
                  {t("reports.expensesByCategory")}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("reports.expensesByCategoryDescription")}
                </p>
              </div>
            </div>

            {report.expenses_by_category.length === 0 ? (
              <EmptyState message={t("reports.noExpenses")} />
            ) : (
              <div className="space-y-5">
                {report.expenses_by_category.map((item) => {
                  const amount = Number(item.amount);
                  const percentage =
                    maxCategoryAmount > 0
                      ? (amount / maxCategoryAmount) * 100
                      : 0;

                  return (
                    <div key={item.category}>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <span className="font-medium">
                            {formatCategory(item.category)}
                          </span>
                          <span className="ml-2 text-xs text-muted-foreground">
                            ({item.count})
                          </span>
                        </div>
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(item.amount)}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="mt-6 rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-2">
              <ChartColumnIncreasing className="size-5 text-primary" />
              <div>
                <h3 className="font-semibold">
                  {t("reports.monthlyComparison")}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("reports.monthlyComparisonDescription")}
                </p>
              </div>
            </div>

            {report.monthly_comparison.length === 0 ? (
              <EmptyState message={t("reports.noMonthlyData")} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">
                        {t("reports.month")}
                      </th>
                      <th className="pb-3 px-4 text-right font-medium">
                        {t("adjustedRevenue")}
                      </th>
                      <th className="pb-3 px-4 text-right font-medium">
                        {t("reports.netReceived")}
                      </th>
                      <th className="pb-3 px-4 text-right font-medium">
                        {t("reports.totalExpenses")}
                      </th>
                      <th className="pb-3 px-4 text-right font-medium">
                        {t("reports.realizedResult")}
                      </th>
                      <th className="pb-3 pl-4 text-right font-medium">
                        {t("reports.projectedResult")}
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {report.monthly_comparison.map((month) => (
                      <tr
                        key={month.month}
                        className="border-b last:border-0"
                      >
                        <td className="py-4 pr-4 font-medium capitalize">
                          {formatMonth(month.month)}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums">
                          {formatCurrency(month.adjusted_revenue)}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums">
                          {formatCurrency(month.received_net)}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums">
                          {formatCurrency(month.expenses_total)}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold tabular-nums">
                          {formatCurrency(month.realized_result)}
                        </td>
                        <td className="py-4 pl-4 text-right font-semibold tabular-nums">
                          {formatCurrency(month.projected_result)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="mt-6 rounded-xl border bg-card p-5 shadow-sm">
            <h3 className="font-semibold">
              {t("reports.revenueBreakdown")}
            </h3>

            <div className="mt-5 space-y-4">
              <MetricRow
                label={t("contractedRevenue")}
                value={formatCurrency(summary.contracted_revenue)}
              />
              <MetricRow
                label={t("additionalRevenue")}
                value={formatCurrency(summary.additional_revenue)}
              />
              <MetricRow
                label={t("discounts")}
                value={formatCurrency(summary.discount_amount)}
              />
              <div className="border-t" />
              <MetricRow
                label={t("adjustedRevenue")}
                value={formatCurrency(summary.adjusted_revenue)}
                strong
              />
              <MetricRow
                label={t("reports.grossReceived")}
                value={formatCurrency(summary.received_gross)}
              />
              <MetricRow
                label={t("reports.refunds")}
                value={formatCurrency(summary.refunded_amount)}
              />
            </div>
          </section>
        </>
      ) : null}
    </AppShell>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
}) {
  return (
    <article className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">
          {label}
        </p>
        <Icon className="size-5 text-primary" />
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight">
        {value}
      </p>
    </article>
  );
}

function MetricRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className={strong ? "font-semibold" : "text-muted-foreground"}>
        {label}
      </span>
      <span
        className={
          strong
            ? "font-bold tabular-nums"
            : "font-medium tabular-nums"
        }
      >
        {value}
      </span>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-lg bg-muted/50 px-4 py-10 text-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}
