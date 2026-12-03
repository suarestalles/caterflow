
"use client";

import { useState } from "react";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { apiRequest, ApiError } from "@/lib/api/client";

type InstallmentMode = "percentage" | "fixed";

type InstallmentDraft = {
  percentage: string;
  amount: string;
  dueDate: string;
};

type PaymentSchedule = {
  id: string;
  total_amount: string;
  currency: string;
  status: "active" | "cancelled";
};

type Props = {
  eventId: string;
  quoteId: string;
  quoteTotal: string | number;
  quoteTerms: string | null;
  onCreated: () => void;
};

const INITIAL_INSTALLMENTS: InstallmentDraft[] = [
  { percentage: "50", amount: "", dueDate: "" },
  { percentage: "50", amount: "", dueDate: "" },
];

export function PaymentScheduleForm({
  eventId,
  quoteId,
  quoteTotal,
  quoteTerms,
  onCreated,
}: Props) {
  const t = useTranslations("EventDetails.scheduleForm");
  const locale = useLocale();

  const [mode, setMode] = useState<InstallmentMode>("percentage");
  const [installments, setInstallments] =
    useState<InstallmentDraft[]>(INITIAL_INSTALLMENTS);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const total = Number(quoteTotal);
  const totalCents = Math.round(total * 100);

  const percentageTotal = installments.reduce(
    (sum, item) => sum + Number(item.percentage || 0),
    0,
  );

  const fixedTotalCents = installments.reduce(
    (sum, item) =>
      sum + Math.round(Number(item.amount || 0) * 100),
    0,
  );

  const validInstallments = installments.every(
    (item) =>
      item.dueDate &&
      (mode === "percentage"
        ? Number(item.percentage) > 0
        : Number(item.amount) > 0),
  );

  const distributionValid =
    mode === "percentage"
      ? Math.abs(percentageTotal - 100) < 0.000001
      : fixedTotalCents === totalCents;

  const isValid =
    total > 0 &&
    installments.length > 0 &&
    validInstallments &&
    distributionValid;

  function formatMoney(value: number) {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "EUR",
    }).format(value);
  }

  function updateInstallment(
    index: number,
    field: keyof InstallmentDraft,
    value: string,
  ) {
    setInstallments((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item,
      ),
    );
  }

  function addInstallment() {
    setInstallments((current) => [
      ...current,
      {
        percentage: "",
        amount: "",
        dueDate: "",
      },
    ]);
  }

  function removeInstallment(index: number) {
    if (installments.length <= 1) return;

    setInstallments((current) =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  function getPreviewAmount(index: number) {
    if (mode === "fixed") {
      return Number(installments[index].amount || 0);
    }

    let remainingCents = totalCents;

    for (let i = 0; i < installments.length; i++) {
      const isLast = i === installments.length - 1;

      const amountCents = isLast
        ? remainingCents
        : Math.round(
            totalCents *
              Number(installments[i].percentage || 0) /
              100,
          );

      if (i === index) {
        return amountCents / 100;
      }

      remainingCents -= amountCents;
    }

    return 0;
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!isValid || isSaving) return;

    setIsSaving(true);
    setError("");

    try {
      await apiRequest<PaymentSchedule>("payments/schedules", {
        method: "POST",
        body: JSON.stringify({
          event_id: eventId,
          quote_id: quoteId,
          total_amount: total.toFixed(2),
          currency: "EUR",
          payment_terms_snapshot: quoteTerms,
          installments: installments.map((item, index) => ({
            installment_number: index + 1,
            installment_type: mode,
            amount:
              mode === "fixed"
                ? Number(item.amount).toFixed(2)
                : null,
            percentage:
              mode === "percentage"
                ? Number(item.percentage).toFixed(2)
                : null,
            due_date: item.dueDate,
          })),
        }),
      });

      onCreated();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t("createError"),
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <p className="text-sm text-muted-foreground">
          {t("description")}
        </p>

        <div className="mt-3 flex items-center justify-between rounded-lg bg-muted/50 p-4">
          <span className="text-sm text-muted-foreground">
            {t("scheduleTotal")}
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {formatMoney(total)}
          </span>
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium">
          {t("calculationMode")}
        </label>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode("percentage")}
            className={`rounded-md border px-3 py-2 text-sm transition ${
              mode === "percentage"
                ? "border-primary bg-primary/10 font-medium text-primary"
                : "hover:bg-muted"
            }`}
          >
            {t("percentageMode")}
          </button>

          <button
            type="button"
            onClick={() => setMode("fixed")}
            className={`rounded-md border px-3 py-2 text-sm transition ${
              mode === "fixed"
                ? "border-primary bg-primary/10 font-medium text-primary"
                : "hover:bg-muted"
            }`}
          >
            {t("fixedMode")}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {installments.map((item, index) => (
          <div
            key={index}
            className="rounded-lg border p-4"
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="font-medium">
                {t("installmentNumber", {
                  number: index + 1,
                })}
              </p>

              <button
                type="button"
                onClick={() => removeInstallment(index)}
                disabled={installments.length <= 1}
                title={t("removeInstallment")}
                className="rounded-md p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:opacity-30"
              >
                <Trash2 className="size-4" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm text-muted-foreground">
                  {mode === "percentage"
                    ? t("percentage")
                    : t("fixedAmount")}
                </label>

                <div className="relative">
                  <input
                    type="number"
                    min="0.01"
                    max={mode === "percentage" ? "100" : undefined}
                    step="0.01"
                    required
                    value={
                      mode === "percentage"
                        ? item.percentage
                        : item.amount
                    }
                    onChange={(event) =>
                      updateInstallment(
                        index,
                        mode === "percentage"
                          ? "percentage"
                          : "amount",
                        event.target.value,
                      )
                    }
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>

                <p className="mt-1 text-xs text-muted-foreground">
                  {t("amountPreview")}:{" "}
                  {formatMoney(getPreviewAmount(index))}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm text-muted-foreground">
                  {t("dueDate")}
                </label>

                <input
                  type="date"
                  required
                  value={item.dueDate}
                  onChange={(event) =>
                    updateInstallment(
                      index,
                      "dueDate",
                      event.target.value,
                    )
                  }
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addInstallment}
        className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <Plus className="size-4" />
        {t("addInstallment")}
      </button>

      <div className="rounded-lg bg-muted/50 p-4">
        <div className="flex justify-between gap-3 text-sm">
          <span className="text-muted-foreground">
            {mode === "percentage"
              ? t("percentageTotal")
              : t("fixedTotal")}
          </span>

          <span
            className={`font-semibold tabular-nums ${
              distributionValid
                ? "text-green-700"
                : "text-destructive"
            }`}
          >
            {mode === "percentage"
              ? `${percentageTotal.toFixed(2)}%`
              : formatMoney(fixedTotalCents / 100)}
          </span>
        </div>

        <p className="mt-2 text-xs text-muted-foreground">
          {mode === "percentage"
            ? t("percentageHint")
            : t("fixedHint", {
                total: formatMoney(total),
              })}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={!isValid || isSaving}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSaving ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            {t("creating")}
          </>
        ) : (
          t("createSchedule")
        )}
      </button>
    </form>
  );
}
