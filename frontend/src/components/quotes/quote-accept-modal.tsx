
"use client";

import { useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { apiRequest, ApiError } from "@/lib/api/client";

type QuoteEvent = {
  id: string;
  name: string;
  client_id: string;
};

type QuoteAcceptPayload = {
  starts_at: string;
  ends_at: string;
  guest_count: number;
  address_line: string;
  address_line_2: string | null;
  postal_code: string;
  city: string;
  province: string;
  country: string;
};

type QuoteAcceptModalProps = {
  quoteId: string;
  quoteNumber: string;
  quoteTitle: string;
  onClose: () => void;
  onSuccess: (event: QuoteEvent) => void;
};

type FormData = {
  startDate: string;
  endDate: string;
  guestCount: string;
  addressLine: string;
  addressLine2: string;
  postalCode: string;
  city: string;
  province: string;
};


const APP_TIMEZONE = "Europe/Madrid";

function localDateTimeToISOString(
  value: string,
  timeZone: string = APP_TIMEZONE,
): string {
  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/,
  );

  if (!match) {
    throw new Error("Invalid date and time.");
  }

  const [, year, month, day, hour, minute] = match;
  const desiredUtc = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
  );

  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  let timestamp = desiredUtc;

  for (let i = 0; i < 3; i++) {
    const parts = formatter.formatToParts(new Date(timestamp));
    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value]),
    );

    const representedUtc = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second),
    );

    const difference = desiredUtc - representedUtc;

    if (difference === 0) break;

    timestamp += difference;
  }

  return new Date(timestamp).toISOString();
}


const INITIAL_FORM: FormData = {
  startDate: "",
  endDate: "",
  guestCount: "",
  addressLine: "",
  addressLine2: "",
  postalCode: "",
  city: "",
  province: "",
};

const inputClass =
  "h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary";

const labelClass = "mb-1.5 block text-sm font-medium";

export function QuoteAcceptModal({
  quoteId,
  quoteNumber,
  quoteTitle,
  onClose,
  onSuccess,
}: QuoteAcceptModalProps) {
  const t = useTranslations("Quotes");

  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  function updateField<K extends keyof FormData>(
    field: K,
    value: FormData[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const requiredValues = [
      form.startDate,
      form.endDate,
      form.guestCount,
      form.addressLine,
      form.postalCode,
      form.city,
      form.province,
    ];

    if (requiredValues.some((value) => !value.trim())) {
      setError(t("acceptRequiredFields"));
      return;
    }

    const startsAt = new Date(localDateTimeToISOString(form.startDate));
    const endsAt = new Date(localDateTimeToISOString(form.endDate));
    const guestCount = Number(form.guestCount);

    if (
      Number.isNaN(startsAt.getTime()) ||
      Number.isNaN(endsAt.getTime()) ||
      startsAt >= endsAt
    ) {
      setError(t("acceptInvalidDateRange"));
      return;
    }

    if (!Number.isInteger(guestCount) || guestCount <= 0) {
      setError(t("acceptInvalidGuestCount"));
      return;
    }

    const payload: QuoteAcceptPayload = {
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      guest_count: guestCount,
      address_line: form.addressLine.trim(),
      address_line_2: form.addressLine2.trim() || null,
      postal_code: form.postalCode.trim(),
      city: form.city.trim(),
      province: form.province.trim(),
      country: "ES",
    };

    setIsSaving(true);

    try {
      const createdEvent = await apiRequest<QuoteEvent>(
        `quotes/${quoteId}/accept`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );

      onSuccess(createdEvent);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t("acceptError"),
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-accept-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border bg-card shadow-xl"
      >
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2
              id="quote-accept-title"
              className="text-lg font-semibold"
            >
              {t("acceptTitle")}
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {quoteNumber} · {quoteTitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label={t("close")}
            className="flex size-9 items-center justify-center rounded-md transition hover:bg-muted disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="space-y-6 overflow-y-auto p-6">
            <p className="text-sm text-muted-foreground">
              {t("acceptDescription")}
            </p>

            {error && (
              <div
                role="alert"
                className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            <section className="space-y-4">
              <h3 className="font-semibold">
                {t("acceptEventInformation")}
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="accept-start" className={labelClass}>
                    {t("acceptStartsAt")} *
                  </label>
                  <input
                    id="accept-start"
                    type="datetime-local"
                    required
                    value={form.startDate}
                    onChange={(event) =>
                      updateField("startDate", event.target.value)
                    }
                    disabled={isSaving}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="accept-end" className={labelClass}>
                    {t("acceptEndsAt")} *
                  </label>
                  <input
                    id="accept-end"
                    type="datetime-local"
                    required
                    value={form.endDate}
                    onChange={(event) =>
                      updateField("endDate", event.target.value)
                    }
                    disabled={isSaving}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="accept-guests" className={labelClass}>
                    {t("acceptGuestCount")} *
                  </label>
                  <input
                    id="accept-guests"
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={form.guestCount}
                    onChange={(event) =>
                      updateField("guestCount", event.target.value)
                    }
                    disabled={isSaving}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <h3 className="font-semibold">
                {t("acceptAddressInformation")}
              </h3>

              <div>
                <label htmlFor="accept-address" className={labelClass}>
                  {t("addressLine")} *
                </label>
                <input
                  id="accept-address"
                  required
                  maxLength={255}
                  value={form.addressLine}
                  onChange={(event) =>
                    updateField("addressLine", event.target.value)
                  }
                  disabled={isSaving}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="accept-address-2" className={labelClass}>
                  {t("addressLine2")}
                </label>
                <input
                  id="accept-address-2"
                  maxLength={255}
                  value={form.addressLine2}
                  onChange={(event) =>
                    updateField("addressLine2", event.target.value)
                  }
                  disabled={isSaving}
                  className={inputClass}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="accept-postal" className={labelClass}>
                    {t("postalCode")} *
                  </label>
                  <input
                    id="accept-postal"
                    required
                    maxLength={20}
                    value={form.postalCode}
                    onChange={(event) =>
                      updateField("postalCode", event.target.value)
                    }
                    disabled={isSaving}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="accept-city" className={labelClass}>
                    {t("city")} *
                  </label>
                  <input
                    id="accept-city"
                    required
                    maxLength={120}
                    value={form.city}
                    onChange={(event) =>
                      updateField("city", event.target.value)
                    }
                    disabled={isSaving}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="accept-province" className={labelClass}>
                    {t("province")} *
                  </label>
                  <input
                    id="accept-province"
                    required
                    maxLength={120}
                    value={form.province}
                    onChange={(event) =>
                      updateField("province", event.target.value)
                    }
                    disabled={isSaving}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>
          </div>

          <div className="flex justify-end gap-3 border-t px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted"
            >
              {t("cancel")}
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {isSaving && <Loader2 className="size-4 animate-spin" />}
              {isSaving ? t("acceptSaving") : t("acceptConfirm")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
