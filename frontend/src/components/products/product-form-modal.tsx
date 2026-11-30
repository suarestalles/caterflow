
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { apiRequest, ApiError } from "@/lib/api/client";

export type ProductType = "product" | "service";

export type ProductUnit =
  | "unit"
  | "kg"
  | "g"
  | "l"
  | "ml"
  | "package"
  | "person"
  | "hour"
  | "day"
  | "service";

export type Product = {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  type: ProductType;
  unit: ProductUnit;
  sku: string | null;
  category_id: string | null;
  sale_price: string | number;
  cost_price: string | number;
  is_active: boolean;
};

export type ProductCategory = {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  is_active: boolean;
};

type ProductFormModalProps = {
  product?: Product | null;
  categories: ProductCategory[];
  onClose: () => void;
  onSuccess: () => void;
};

const UNITS: ProductUnit[] = [
  "unit",
  "kg",
  "g",
  "l",
  "ml",
  "package",
  "person",
  "hour",
  "day",
  "service",
];

export function ProductFormModal({
  product,
  categories,
  onClose,
  onSuccess,
}: ProductFormModalProps) {
  const t = useTranslations("Products");
  const isEditing = Boolean(product);

  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(
    product?.description ?? "",
  );
  const [type, setType] = useState<ProductType>(
    product?.type ?? "product",
  );
  const [unit, setUnit] = useState<ProductUnit>(
    product?.unit ?? "unit",
  );
  const [sku, setSku] = useState(product?.sku ?? "");
  const [categoryId, setCategoryId] = useState(
    product?.category_id ?? "",
  );
  const [salePrice, setSalePrice] = useState(
    String(product?.sale_price ?? "0.00"),
  );
  const [costPrice, setCostPrice] = useState(
    String(product?.cost_price ?? "0.00"),
  );

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSaving) onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!name.trim()) {
      setError(t("nameRequired"));
      return;
    }

    const sale = Number(salePrice);
    const cost = Number(costPrice);

    if (
      !Number.isFinite(sale) ||
      !Number.isFinite(cost) ||
      sale < 0 ||
      cost < 0
    ) {
      setError(t("invalidPrice"));
      return;
    }

    setIsSaving(true);

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      type,
      unit,
      sku: sku.trim() || null,
      category_id: categoryId || null,
      sale_price: sale,
      cost_price: cost,
    };

    try {
      if (product) {
        await apiRequest<Product>(`products/${product.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest<Product>("products/", {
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

  const inputClass =
    "mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary";

  const labelClass = "text-sm font-medium";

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
        aria-labelledby="product-form-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-card shadow-xl"
      >
        <div className="flex items-start justify-between border-b p-5">
          <div>
            <h2 id="product-form-title" className="text-lg font-semibold">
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
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={inputClass}
                  placeholder={t("namePlaceholder")}
                />
              </label>
            </div>

            <div>
              <label className={labelClass}>
                {t("type")}
                <select
                  value={type}
                  onChange={(event) =>
                    setType(event.target.value as ProductType)
                  }
                  className={inputClass}
                >
                  <option value="product">{t("productType")}</option>
                  <option value="service">{t("serviceType")}</option>
                </select>
              </label>
            </div>

            <div>
              <label className={labelClass}>
                {t("unit")}
                <select
                  value={unit}
                  onChange={(event) =>
                    setUnit(event.target.value as ProductUnit)
                  }
                  className={inputClass}
                >
                  {UNITS.map((value) => (
                    <option key={value} value={value}>
                      {t(`units.${value}`)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div>
              <label className={labelClass}>
                {t("sku")}
                <input
                  maxLength={50}
                  value={sku}
                  onChange={(event) => setSku(event.target.value)}
                  className={inputClass}
                  placeholder={t("skuPlaceholder")}
                />
              </label>
            </div>

            <div>
              <label className={labelClass}>
                {t("category")}
                <select
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className={inputClass}
                >
                  <option value="">{t("noCategory")}</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div>
              <label className={labelClass}>
                {t("salePrice")} *
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={salePrice}
                  onChange={(event) => setSalePrice(event.target.value)}
                  className={inputClass}
                />
              </label>
            </div>

            <div>
              <label className={labelClass}>
                {t("costPrice")} *
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={costPrice}
                  onChange={(event) => setCostPrice(event.target.value)}
                  className={inputClass}
                />
              </label>
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>
                {t("description")}
                <textarea
                  rows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
            </div>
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
              {isSaving ? t("saving") : isEditing ? t("saveChanges") : t("create")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
