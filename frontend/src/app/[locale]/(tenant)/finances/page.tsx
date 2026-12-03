
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CircleDollarSign,
  Coins,
  RefreshCw,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { apiRequest, ApiError } from "@/lib/api/client";

type FinancialOverview = {
  contracted_revenue: string;
  additional_revenue: string;
  discount_amount: string;
  adjusted_revenue: string;
  received_gross: string;
  refunded_amount: string;
  received_net: string;
  outstanding_receivables: string;
  expenses_total: string;
  expenses_paid: string;
  expenses_outstanding: string;
  staff_cost_total: string;
  staff_cost_estimated: string;
  staff_paid: string;
  staff_outstanding: string;
  realized_result: string;
  projected_result: string;
};

export default function FinancesPage() {
  const t = useTranslations("Finance");
  const locale = useLocale();

  const [overview, setOverview] = useState<FinancialOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const formatCurrency = (value: string | number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "EUR",
    }).format(Number(value));

  const fetchOverview = useCallback(async () => {
    return apiRequest<FinancialOverview>("finance/overview");
  }, []);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await fetchOverview();
      setOverview(response);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("loadError"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchOverview, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialOverview() {
      try {
        const response = await fetchOverview();

        if (!cancelled) {
          setOverview(response);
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

    void loadInitialOverview();

    return () => {
      cancelled = true;
    };
  }, [fetchOverview, t]);

  const metrics = overview
    ? [
        {
          label: t("contractedRevenue"),
          value: overview.contracted_revenue,
          description: t("contractedRevenueDescription"),
          icon: Coins,
        },
        {
          label: t("adjustedRevenue"),
          value: overview.adjusted_revenue,
          description: t("adjustedRevenueDescription"),
          icon: TrendingUp,
        },
        {
          label: t("receivedNet"),
          value: overview.received_net,
          description: t("receivedNetDescription"),
          icon: Wallet,
        },
        {
          label: t("outstandingReceivables"),
          value: overview.outstanding_receivables,
          description: t("outstandingReceivablesDescription"),
          icon: CircleDollarSign,
        },
      ]
    : [];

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

        <div className="flex justify-end gap-2">
            <button
            type="button"
            onClick={() => void loadOverview()}
            disabled={isLoading}
            className="flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
            >
            <RefreshCw
                className={`size-4 ${isLoading ? "animate-spin" : ""}`}
            />
            {t("refresh")}
            </button>

            <Link
                href="/finances/receivables"
                className="flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition hover:bg-muted"
                >
                {t("receivablesPage.title")}
            </Link>

            <Link
                href="/finances/payables"
                className="flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition hover:bg-muted"
                >
                {t("payablesPage.title")}
            </Link>

            <Link
                href="/finances/reports"
                className="flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition hover:bg-muted"
                >
                {t("reports.title")}
            </Link>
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
            onClick={() => void loadOverview()}
            className="font-semibold underline underline-offset-4"
          >
            {t("retry")}
          </button>
        </div>
      )}

      {isLoading && !overview ? (
        <div className="rounded-xl border bg-card px-4 py-16 text-center text-sm text-muted-foreground">
          {t("loading")}
        </div>
      ) : overview ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => {
              const Icon = metric.icon;

              return (
                <article
                  key={metric.label}
                  className="rounded-xl border bg-card p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-muted-foreground">
                      {metric.label}
                    </p>
                    <Icon className="size-5 text-primary" />
                  </div>

                  <p className="mt-4 text-2xl font-bold tracking-tight">
                    {formatCurrency(metric.value)}
                  </p>

                  <p className="mt-2 text-xs text-muted-foreground">
                    {metric.description}
                  </p>
                </article>
              );
            })}
          </section>

          <section className="mt-6 grid gap-6 xl:grid-cols-2">
            <article className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="mb-5">
                <h3 className="font-semibold">{t("cashFlowTitle")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("cashFlowDescription")}
                </p>
              </div>

              <div className="space-y-4">
                <MetricRow
                  label={t("grossReceived")}
                  value={formatCurrency(overview.received_gross)}
                />
                <MetricRow
                  label={t("refunds")}
                  value={formatCurrency(overview.refunded_amount)}
                />
                <MetricRow
                  label={t("netReceived")}
                  value={formatCurrency(overview.received_net)}
                  strong
                />
                <div className="border-t" />
                <MetricRow
                  label={t("expensesPaid")}
                  value={formatCurrency(overview.expenses_paid)}
                />
                <MetricRow
                  label={t("staffPaid")}
                  value={formatCurrency(overview.staff_paid)}
                />
              </div>
            </article>

            <article className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="mb-5">
                <h3 className="font-semibold">{t("costsTitle")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("costsDescription")}
                </p>
              </div>

              <div className="space-y-4">
                <MetricRow
                  label={t("totalExpenses")}
                  value={formatCurrency(overview.expenses_total)}
                />
                <MetricRow
                  label={t("expensesOutstanding")}
                  value={formatCurrency(overview.expenses_outstanding)}
                />
                <div className="border-t" />
                <MetricRow
                  label={t("realizedStaffCost")}
                  value={formatCurrency(overview.staff_cost_total)}
                />
                <MetricRow
                  label={t("estimatedStaffCost")}
                  value={formatCurrency(overview.staff_cost_estimated)}
                />
                <MetricRow
                  label={t("staffOutstanding")}
                  value={formatCurrency(overview.staff_outstanding)}
                />
              </div>
            </article>
          </section>

          <section className="mt-6 grid gap-4 md:grid-cols-2">
            <article className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <ArrowDownRight className="size-5" />
                <h3 className="text-sm font-medium">
                  {t("realizedResult")}
                </h3>
              </div>

              <p className="mt-3 text-3xl font-bold tracking-tight">
                {formatCurrency(overview.realized_result)}
              </p>

              <p className="mt-2 text-sm text-muted-foreground">
                {t("realizedResultDescription")}
              </p>
            </article>

            <article className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <ArrowUpRight className="size-5" />
                <h3 className="text-sm font-medium">
                  {t("projectedResult")}
                </h3>
              </div>

              <p className="mt-3 text-3xl font-bold tracking-tight">
                {formatCurrency(overview.projected_result)}
              </p>

              <p className="mt-2 text-sm text-muted-foreground">
                {t("projectedResultDescription")}
              </p>
            </article>
          </section>

          <section className="mt-6 rounded-xl border bg-card p-5 shadow-sm">
            <h3 className="font-semibold">{t("revenueBreakdown")}</h3>

            <div className="mt-5 space-y-4">
              <MetricRow
                label={t("contractedRevenue")}
                value={formatCurrency(overview.contracted_revenue)}
              />
              <MetricRow
                label={t("additionalRevenue")}
                value={formatCurrency(overview.additional_revenue)}
              />
              <MetricRow
                label={t("discounts")}
                value={formatCurrency(overview.discount_amount)}
              />
              <div className="border-t" />
              <MetricRow
                label={t("adjustedRevenue")}
                value={formatCurrency(overview.adjusted_revenue)}
                strong
              />
            </div>
          </section>
        </>
      ) : null}
    </AppShell>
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
      <span className={strong ? "font-bold tabular-nums" : "font-medium tabular-nums"}>
        {value}
      </span>
    </div>
  );
}
