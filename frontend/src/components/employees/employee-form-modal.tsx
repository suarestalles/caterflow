
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { apiRequest, ApiError } from "@/lib/api/client";

export type EmploymentType = "employee" | "freelancer";
export type CompensationType = "hourly" | "fixed";

export type Employee = {
  id: string;
  tenant_id: string;
  name: string;
  employment_type: EmploymentType;
  position: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  default_compensation_type: CompensationType | null;
  default_compensation_rate: string | number | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

type EmployeeFormModalProps = {
  employee?: Employee | null;
  onClose: () => void;
  onSuccess: () => void;
};

const INITIAL_FORM = {
  name: "",
  employment_type: "employee" as EmploymentType,
  position: "",
  email: "",
  phone: "",
  notes: "",
  default_compensation_type: "hourly" as CompensationType,
  default_compensation_rate: "",
};

const inputClass =
  "mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary";

const labelClass = "text-sm font-medium";

export function EmployeeFormModal(props: EmployeeFormModalProps) {
  return (
    <EmployeeFormModalContent
      key={props.employee?.id ?? "new"}
      {...props}
    />
  );
}

function EmployeeFormModalContent({
  employee,
  onClose,
  onSuccess,
}: EmployeeFormModalProps) {
  const t = useTranslations("Employees");
  const isEditing = Boolean(employee);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

    const [formData, setFormData] = useState(() => {
    if (!employee) return INITIAL_FORM;

    return {
      name: employee.name,
      employment_type: employee.employment_type,
      position: employee.position ?? "",
      email: employee.email ?? "",
      phone: employee.phone ?? "",
      notes: employee.notes ?? "",
      default_compensation_type:
        employee.default_compensation_type ?? "hourly",
      default_compensation_rate:
        employee.default_compensation_rate == null
          ? ""
          : String(employee.default_compensation_rate),
    };
  });

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSaving) onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  function updateField<K extends keyof typeof INITIAL_FORM>(
    field: K,
    value: (typeof INITIAL_FORM)[K],
  ) {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const name = formData.name.trim();

    if (!name) {
      setError(t("nameRequired"));
      return;
    }

    const rateText = formData.default_compensation_rate.trim();
    const rate = rateText ? Number(rateText) : null;

    if (rate !== null && (!Number.isFinite(rate) || rate <= 0)) {
      setError(t("invalidCompensation"));
      return;
    }

    setIsSaving(true);

    const payload = {
      name,
      employment_type: formData.employment_type,
      position: formData.position.trim() || null,
      email: formData.email.trim().toLowerCase() || null,
      phone: formData.phone.trim() || null,
      notes: formData.notes.trim() || null,
      default_compensation_type: rate === null
        ? null
        : formData.default_compensation_type,
      default_compensation_rate: rate,
    };

    try {
      if (employee) {
        await apiRequest<Employee>(`employees/${employee.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest<Employee>("employees/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      onSuccess();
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
        aria-labelledby="employee-form-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-card shadow-xl"
      >
        <div className="flex items-start justify-between border-b p-5">
          <div>
            <h2 id="employee-form-title" className="text-lg font-semibold">
              {isEditing ? t("editTitle") : t("createTitle")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {isEditing ? t("editDescription") : t("createDescription")}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label={t("close")}
            className="rounded-md p-2 text-muted-foreground hover:bg-muted disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {error && (
            <div
              role="alert"
              className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelClass}>
                {t("name")} *
                <input
                  required
                  maxLength={200}
                  value={formData.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  className={inputClass}
                />
              </label>
            </div>

            <div>
              <label className={labelClass}>
                {t("employmentType")}
                <select
                  value={formData.employment_type}
                  onChange={(event) =>
                    updateField(
                      "employment_type",
                      event.target.value as EmploymentType,
                    )
                  }
                  className={inputClass}
                >
                  <option value="employee">{t("employeeType")}</option>
                  <option value="freelancer">{t("freelancerType")}</option>
                </select>
              </label>
            </div>

            <div>
              <label className={labelClass}>
                {t("position")}
                <input
                  maxLength={120}
                  value={formData.position}
                  onChange={(event) =>
                    updateField("position", event.target.value)
                  }
                  className={inputClass}
                />
              </label>
            </div>

            <div>
              <label className={labelClass}>
                {t("email")}
                <input
                  type="email"
                  maxLength={254}
                  value={formData.email}
                  onChange={(event) =>
                    updateField("email", event.target.value)
                  }
                  className={inputClass}
                />
              </label>
            </div>

            <div>
              <label className={labelClass}>
                {t("phone")}
                <input
                  type="tel"
                  maxLength={30}
                  value={formData.phone}
                  onChange={(event) =>
                    updateField("phone", event.target.value)
                  }
                  className={inputClass}
                />
              </label>
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="font-semibold">{t("compensation")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("compensationDescription")}
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  {t("compensationType")}
                  <select
                    value={formData.default_compensation_type}
                    onChange={(event) =>
                      updateField(
                        "default_compensation_type",
                        event.target.value as CompensationType,
                      )
                    }
                    className={inputClass}
                  >
                    <option value="hourly">{t("hourly")}</option>
                    <option value="fixed">{t("fixed")}</option>
                  </select>
                </label>
              </div>

              <div>
                <label className={labelClass}>
                  {t("compensationRate")}
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={formData.default_compensation_rate}
                    onChange={(event) =>
                      updateField(
                        "default_compensation_rate",
                        event.target.value,
                      )
                    }
                    className={inputClass}
                    placeholder="0.00"
                  />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className={labelClass}>
              {t("notes")}
              <textarea
                rows={3}
                value={formData.notes}
                onChange={(event) => updateField("notes", event.target.value)}
                className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="h-10 rounded-md border px-4 text-sm font-medium hover:bg-muted disabled:opacity-50"
            >
              {t("cancel")}
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {isSaving && <Loader2 className="size-4 animate-spin" />}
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
