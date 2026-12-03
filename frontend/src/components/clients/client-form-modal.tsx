
"use client";

import { useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { apiRequest, ApiError } from "@/lib/api/client";

export type Client = {
  id: string;
  tenant_id: string;
  client_type: "individual" | "company";
  name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  address_line: string | null;
  address_line_2: string | null;
  postal_code: string | null;
  city: string | null;
  province: string | null;
  country: string;
  notes: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

type ClientFormData = {
  client_type: "individual" | "company";
  name: string;
  contact_person: string;
  email: string;
  phone: string;
  address_line: string;
  address_line_2: string;
  postal_code: string;
  city: string;
  province: string;
  country: string;
  notes: string;
};

type ClientFormModalProps = {
  client?: Client | null;
  onClose: () => void;
  onSuccess: (client: Client) => void;
};

const INITIAL_FORM: ClientFormData = {
  client_type: "individual",
  name: "",
  contact_person: "",
  email: "",
  phone: "",
  address_line: "",
  address_line_2: "",
  postal_code: "",
  city: "",
  province: "",
  country: "ES",
  notes: "",
};

const inputClassName =
  "h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary";

const labelClassName = "mb-1.5 block text-sm font-medium";

export function ClientFormModal(props: ClientFormModalProps) {
  return (
    <ClientFormModalContent
      key={props.client?.id ?? "new"}
      {...props}
    />
  );
}

function ClientFormModalContent({
  client,
  onClose,
  onSuccess,
}: ClientFormModalProps) {
  const t = useTranslations("Clients");

    const [formData, setFormData] = useState<ClientFormData>(() => {
    if (!client) return INITIAL_FORM;

    return {
      client_type: client.client_type,
      name: client.name,
      contact_person: client.contact_person ?? "",
      email: client.email ?? "",
      phone: client.phone ?? "",
      address_line: client.address_line ?? "",
      address_line_2: client.address_line_2 ?? "",
      postal_code: client.postal_code ?? "",
      city: client.city ?? "",
      province: client.province ?? "",
      country: client.country,
      notes: client.notes ?? "",
    };
  });

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const isEditing = Boolean(client);

  function updateField<K extends keyof ClientFormData>(
    field: K,
    value: ClientFormData[K],
  ) {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const payload = {
      client_type: formData.client_type,
      name: formData.name.trim(),
      contact_person: formData.contact_person.trim() || null,
      email: formData.email.trim().toLowerCase() || null,
      phone: formData.phone.trim() || null,
      address_line: formData.address_line.trim() || null,
      address_line_2: formData.address_line_2.trim() || null,
      postal_code: formData.postal_code.trim() || null,
      city: formData.city.trim() || null,
      province: formData.province.trim() || null,
      country: formData.country.trim().toUpperCase(),
      notes: formData.notes.trim() || null,
    };

    if (!payload.name) {
      setError(t("nameRequired"));
      return;
    }

    if (!payload.email && !payload.phone) {
      setError(t("contactRequired"));
      return;
    }

    if (payload.country.length !== 2) {
      setError(t("countryInvalid"));
      return;
    }

    setIsSaving(true);

    try {
      const savedClient = await apiRequest<Client>(
        isEditing ? `clients/${client!.id}` : "clients/",
        {
          method: isEditing ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );

      onSuccess(savedClient);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : isEditing
            ? t("updateError")
            : t("createError"),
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
        aria-labelledby="client-form-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border bg-card shadow-xl"
      >
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2
              id="client-form-title"
              className="text-lg font-semibold"
            >
              {isEditing ? t("editTitle") : t("createTitle")}
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {isEditing
                ? t("editDescription")
                : t("createDescription")}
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
            {error && (
              <div
                role="alert"
                className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            <section className="space-y-4">
              <h3 className="font-semibold">{t("basicInformation")}</h3>

              <div>
                <label className={labelClassName}>
                  {t("type")}
                </label>

                <div className="flex gap-4">
                  {(["individual", "company"] as const).map((type) => (
                    <label
                      key={type}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                    >
                      <input
                        type="radio"
                        name="client_type"
                        value={type}
                        checked={formData.client_type === type}
                        onChange={() => updateField("client_type", type)}
                        disabled={isSaving}
                        className="accent-primary"
                      />
                      {t(type)}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="client-name" className={labelClassName}>
                  {t("name")} *
                </label>
                <input
                  id="client-name"
                  required
                  maxLength={200}
                  value={formData.name}
                  onChange={(event) =>
                    updateField("name", event.target.value)
                  }
                  disabled={isSaving}
                  className={inputClassName}
                  autoFocus
                />
              </div>

              <div>
                <label
                  htmlFor="client-contact-person"
                  className={labelClassName}
                >
                  {t("contactPerson")}
                </label>
                <input
                  id="client-contact-person"
                  maxLength={200}
                  value={formData.contact_person}
                  onChange={(event) =>
                    updateField("contact_person", event.target.value)
                  }
                  disabled={isSaving}
                  className={inputClassName}
                />
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <h3 className="font-semibold">{t("contactInformation")}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("contactRequired")}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="client-email" className={labelClassName}>
                    {t("email")}
                  </label>
                  <input
                    id="client-email"
                    type="email"
                    maxLength={254}
                    value={formData.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    disabled={isSaving}
                    className={inputClassName}
                  />
                </div>

                <div>
                  <label htmlFor="client-phone" className={labelClassName}>
                    {t("phone")}
                  </label>
                  <input
                    id="client-phone"
                    type="tel"
                    maxLength={30}
                    value={formData.phone}
                    onChange={(event) =>
                      updateField("phone", event.target.value)
                    }
                    disabled={isSaving}
                    className={inputClassName}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <h3 className="font-semibold">{t("addressInformation")}</h3>

              <div>
                <label
                  htmlFor="client-address"
                  className={labelClassName}
                >
                  {t("addressLine")}
                </label>
                <input
                  id="client-address"
                  maxLength={255}
                  value={formData.address_line}
                  onChange={(event) =>
                    updateField("address_line", event.target.value)
                  }
                  disabled={isSaving}
                  className={inputClassName}
                />
              </div>

              <div>
                <label
                  htmlFor="client-address-2"
                  className={labelClassName}
                >
                  {t("addressLine2")}
                </label>
                <input
                  id="client-address-2"
                  maxLength={255}
                  value={formData.address_line_2}
                  onChange={(event) =>
                    updateField("address_line_2", event.target.value)
                  }
                  disabled={isSaving}
                  className={inputClassName}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="client-postal-code"
                    className={labelClassName}
                  >
                    {t("postalCode")}
                  </label>
                  <input
                    id="client-postal-code"
                    maxLength={20}
                    value={formData.postal_code}
                    onChange={(event) =>
                      updateField("postal_code", event.target.value)
                    }
                    disabled={isSaving}
                    className={inputClassName}
                  />
                </div>

                <div>
                  <label htmlFor="client-city" className={labelClassName}>
                    {t("city")}
                  </label>
                  <input
                    id="client-city"
                    maxLength={100}
                    value={formData.city}
                    onChange={(event) =>
                      updateField("city", event.target.value)
                    }
                    disabled={isSaving}
                    className={inputClassName}
                  />
                </div>

                <div>
                  <label
                    htmlFor="client-province"
                    className={labelClassName}
                  >
                    {t("province")}
                  </label>
                  <input
                    id="client-province"
                    maxLength={100}
                    value={formData.province}
                    onChange={(event) =>
                      updateField("province", event.target.value)
                    }
                    disabled={isSaving}
                    className={inputClassName}
                  />
                </div>

                <div>
                  <label
                    htmlFor="client-country"
                    className={labelClassName}
                  >
                    {t("country")}
                  </label>
                  <input
                    id="client-country"
                    required
                    minLength={2}
                    maxLength={2}
                    value={formData.country}
                    onChange={(event) =>
                      updateField("country", event.target.value)
                    }
                    disabled={isSaving}
                    className={inputClassName}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <h3 className="font-semibold">{t("additionalInformation")}</h3>

              <div>
                <label htmlFor="client-notes" className={labelClassName}>
                  {t("notes")}
                </label>
                <textarea
                  id="client-notes"
                  rows={4}
                  maxLength={2000}
                  value={formData.notes}
                  onChange={(event) =>
                    updateField("notes", event.target.value)
                  }
                  disabled={isSaving}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </section>
          </div>

          <div className="flex justify-end gap-3 border-t px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-md border px-4 py-2 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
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
              {isSaving
                ? t("saving")
                : isEditing
                  ? t("saveChanges")
                  : t("create")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
