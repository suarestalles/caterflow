
"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { apiRequest, ApiError } from "@/lib/api/client";

type PaymentMethod = "cash" | "card" | "bank_transfer" | "other";

type PaymentRegistrationFormProps = {
  installmentId: string;
  outstandingAmount: number;
  currency: string;
  onCreated: () => void;
};

function getLocalDateTime() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;

  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
}

export function PaymentRegistrationForm({
  installmentId,
  outstandingAmount,
  currency,
  onCreated,
}: PaymentRegistrationFormProps) {
  const t = useTranslations("EventDetails.paymentForm");

  const [isOpen, setIsOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [receivedAt, setReceivedAt] = useState(getLocalDateTime);
  const [method, setMethod] = useState<PaymentMethod>("bank_transfer");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const formattedOutstanding = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format(outstandingAmount);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      setError(t("invalidAmount"));
      return;
    }

    if (paymentAmount > outstandingAmount) {
      setError(t("exceedsOutstanding"));
      return;
    }

    if (!receivedAt) {
      setError(t("requiredDate"));
      return;
    }

    setIsSaving(true);

    try {
      await apiRequest("payments/", {
        method: "POST",
        body: JSON.stringify({
          installment_id: installmentId,
          amount: paymentAmount.toFixed(2),
          received_at: new Date(receivedAt).toISOString(),
          method,
          external_reference: reference.trim() || null,
          notes: notes.trim() || null,
        }),
      });

      setIsOpen(false);
      setAmount("");
      setReference("");
      setNotes("");
      setReceivedAt(getLocalDateTime());

      onCreated();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("saveError"),
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (outstandingAmount <= 0) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setIsOpen(true);
        }}
        className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition hover:bg-primary/90"
      >
        <Plus className="size-3.5" />
        {t("register")}
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) {
              setIsOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-registration-title"
            className="w-full max-w-lg rounded-xl border bg-card p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3
                id="payment-registration-title"
                className="text-lg font-semibold"
              >
                {t("title")}
              </h3>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isSaving}
                aria-label={t("close")}
                className="rounded-md p-2 text-muted-foreground transition hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mb-5 rounded-lg bg-muted/50 p-3">
              <p className="text-sm text-muted-foreground">
                {t("outstanding")}
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums">
                {formattedOutstanding}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="payment-amount"
                  className="mb-1.5 block text-sm font-medium"
                >
                  {t("amount")}
                </label>
                <input
                  id="payment-amount"
                  type="number"
                  min="0.01"
                  max={outstandingAmount}
                  step="0.01"
                  required
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label
                  htmlFor="payment-received-at"
                  className="mb-1.5 block text-sm font-medium"
                >
                  {t("receivedAt")}
                </label>
                <input
                  id="payment-received-at"
                  type="datetime-local"
                  required
                  value={receivedAt}
                  onChange={(event) => setReceivedAt(event.target.value)}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label
                  htmlFor="payment-method"
                  className="mb-1.5 block text-sm font-medium"
                >
                  {t("method")}
                </label>
                <select
                  id="payment-method"
                  value={method}
                  onChange={(event) =>
                    setMethod(event.target.value as PaymentMethod)
                  }
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="cash">{t("methods.cash")}</option>
                  <option value="card">{t("methods.card")}</option>
                  <option value="bank_transfer">
                    {t("methods.bank_transfer")}
                  </option>
                  <option value="other">{t("methods.other")}</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="payment-reference"
                  className="mb-1.5 block text-sm font-medium"
                >
                  {t("reference")}
                </label>
                <input
                  id="payment-reference"
                  type="text"
                  maxLength={150}
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label
                  htmlFor="payment-notes"
                  className="mb-1.5 block text-sm font-medium"
                >
                  {t("notes")}
                </label>
                <textarea
                  id="payment-notes"
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  className="w-full resize-y rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
                >
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={isSaving}
                  className="rounded-md border px-4 py-2 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
                >
                  {t("cancel")}
                </button>

                <button
                  type="submit"
                  disabled={isSaving || !amount}
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
                >
                  {isSaving && (
                    <Loader2 className="size-4 animate-spin" />
                  )}
                  {t("save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
