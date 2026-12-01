
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { apiRequest, ApiError } from "@/lib/api/client";

type Client = {
  id: string;
  name: string;
  archived_at: string | null;
};

type Product = {
  id: string;
  name: string;
  type: "product" | "service";
  unit: string;
  sale_price: string | number;
  is_active: boolean;
};

type Menu = {
  id: string;
  name: string;
  description: string | null;
  price_per_person: string | number;
  is_active: boolean;
};

type QuoteItem = {
  id?: string;
  product_id?: string | null;
  menu_id?: string | null;
  name: string;
  description: string | null;
  unit: string | null;
  quantity: string | number;
  unit_price: string | number;
  total_price?: string | number;
  position: number;
};

export type Quote = {
  id: string;
  client_id: string;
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
  items: QuoteItem[];
};

type QuoteFormModalProps = {
  quote?: Quote | null;
  onClose: () => void;
  onSuccess: () => void;
};

type ListResponse<T> = {
  items: T[];
  total: number;
  offset: number;
  limit: number;
};

type FormItem = {
  source: "menu" | "product" | "custom";
  product_id?: string;
  menu_id?: string;
  name: string;
  description: string;
  unit: string;
  quantity: string;
  unit_price: string;
};

const inputClass =
  "mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary";

const labelClass = "mb-1.5 block text-sm font-medium";

const units = [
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

export function QuoteFormModal({
  quote,
  onClose,
  onSuccess,
}: QuoteFormModalProps) {
  const t = useTranslations("Quotes");
  const isEditing = Boolean(quote);

  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);

  const [clientId, setClientId] = useState(quote?.client_id ?? "");
  const [title, setTitle] = useState(quote?.title ?? "");
  const [description, setDescription] = useState(
    quote?.description ?? "",
  );
  const [validUntil, setValidUntil] = useState(
    quote?.valid_until ?? "",
  );
  const [discount, setDiscount] = useState(
    String(quote?.discount_amount ?? "0.00"),
  );
  const [tax, setTax] = useState(String(quote?.tax_amount ?? "0.00"));
  const [notes, setNotes] = useState(quote?.notes ?? "");
  const [terms, setTerms] = useState(quote?.terms ?? "");

  const [items, setItems] = useState<FormItem[]>(
    quote?.items.map((item) => ({
      source: item.menu_id
        ? "menu"
        : item.product_id
          ? "product"
          : "custom",
      product_id: item.product_id ?? undefined,
      menu_id: item.menu_id ?? undefined,
      name: item.name,
      description: item.description ?? "",
      unit: item.unit ?? "unit",
      quantity: String(item.quantity),
      unit_price: String(item.unit_price),
    })) ?? [],
  );

  const [selectedMenuId, setSelectedMenuId] = useState("");
  const [menuQuantity, setMenuQuantity] = useState("1");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [productQuantity, setProductQuantity] = useState("1");

  const [customName, setCustomName] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [customUnit, setCustomUnit] = useState("unit");
  const [customQuantity, setCustomQuantity] = useState("1");
  const [customPrice, setCustomPrice] = useState("0.00");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCatalogs() {
      setIsLoading(true);

      try {
        const [clientResponse, productResponse, menuResponse] =
          await Promise.all([
            apiRequest<ListResponse<Client>>(
              "clients/?offset=0&limit=100&status=all",
            ),
            apiRequest<ListResponse<Product>>(
              "products/?offset=0&limit=100&status=active",
            ),
            apiRequest<ListResponse<Menu>>(
              "menus/?offset=0&limit=100&status=active",
            ),
          ]);

        if (!cancelled) {
          setClients(
            clientResponse.items.filter((client) => !client.archived_at),
          );
          setProducts(productResponse.items);
          setMenus(menuResponse.items);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : t("catalogLoadError"),
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadCatalogs();

    return () => {
      cancelled = true;
    };
  }, [t]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSaving) onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  function addMenu() {
    const menu = menus.find((item) => item.id === selectedMenuId);
    const quantity = Number(menuQuantity);

    if (!menu || !Number.isFinite(quantity) || quantity <= 0) {
      setError(t("invalidItem"));
      return;
    }

    if (items.some((item) => item.menu_id === menu.id)) {
      setError(t("duplicateMenu"));
      return;
    }

    setItems((current) => [
      ...current,
      {
        source: "menu",
        menu_id: menu.id,
        name: menu.name,
        description: menu.description ?? "",
        unit: "person",
        quantity: String(quantity),
        unit_price: String(menu.price_per_person),
      },
    ]);

    setSelectedMenuId("");
    setMenuQuantity("1");
    setError("");
  }

  function addProduct() {
    const product = products.find(
      (item) => item.id === selectedProductId,
    );
    const quantity = Number(productQuantity);

    if (!product || !Number.isFinite(quantity) || quantity <= 0) {
      setError(t("invalidItem"));
      return;
    }

    setItems((current) => [
      ...current,
      {
        source: "product",
        product_id: product.id,
        name: product.name,
        description: "",
        unit: product.unit,
        quantity: String(quantity),
        unit_price: String(product.sale_price),
      },
    ]);

    setSelectedProductId("");
    setProductQuantity("1");
    setError("");
  }

  function addCustomItem() {
    const quantity = Number(customQuantity);
    const price = Number(customPrice);

    if (
      !customName.trim() ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError(t("invalidItem"));
      return;
    }

    setItems((current) => [
      ...current,
      {
        source: "custom",
        name: customName.trim(),
        description: customDescription.trim(),
        unit: customUnit,
        quantity: String(quantity),
        unit_price: String(price),
      },
    ]);

    setCustomName("");
    setCustomDescription("");
    setCustomQuantity("1");
    setCustomPrice("0.00");
    setError("");
  }

  function updateItem(
    index: number,
    field: "quantity" | "unit_price",
    value: string,
  ) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  function removeItem(index: number) {
    setItems((current) =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  const subtotal = items.reduce((total, item) => {
    const quantity = Number(item.quantity);
    const price = Number(item.unit_price);

    if (!Number.isFinite(quantity) || !Number.isFinite(price)) {
      return total;
    }

    return total + quantity * price;
  }, 0);

  const discountValue = Math.max(0, Number(discount) || 0);
  const taxValue = Math.max(0, Number(tax) || 0);
  const total = Math.max(0, subtotal - discountValue + taxValue);

  function formatPrice(value: number | string) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "EUR",
    }).format(Number(value));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!clientId || !title.trim() || items.length === 0) {
      setError(t("requiredFields"));
      return;
    }

    if (
      items.some((item) => {
        const quantity = Number(item.quantity);
        const price = Number(item.unit_price);

        return (
          !Number.isFinite(quantity) ||
          quantity <= 0 ||
          !Number.isFinite(price) ||
          price < 0
        );
      })
    ) {
      setError(t("invalidItem"));
      return;
    }

    if (
      !Number.isFinite(discountValue) ||
      !Number.isFinite(taxValue) ||
      discountValue > subtotal
    ) {
      setError(t("invalidTotals"));
      return;
    }

    const payload = {
      client_id: clientId,
      title: title.trim(),
      description: description.trim() || null,
      valid_until: validUntil || null,
      discount_amount: discountValue,
      tax_amount: taxValue,
      notes: notes.trim() || null,
      terms: terms.trim() || null,
      items: items.map((item, index) => ({
        product_id: item.product_id ?? null,
        menu_id: item.menu_id ?? null,
        name: item.source === "custom" ? item.name : undefined,
        description: item.description || null,
        unit: item.unit || null,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        position: index,
      })),
    };

    setIsSaving(true);

    try {
      if (quote) {
        await apiRequest<Quote>(`quotes/${quote.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest<Quote>("quotes/", {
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
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-form-title"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border bg-card shadow-xl"
      >
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 id="quote-form-title" className="text-lg font-semibold">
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
            className="flex size-9 items-center justify-center rounded-md transition hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-6 overflow-y-auto p-6">
            {error && (
              <div role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            {isLoading ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                {t("loadingCatalogs")}
              </p>
            ) : (
              <>
                <section className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="quote-client">
                      {t("client")} *
                    </label>
                    <select
                      id="quote-client"
                      required
                      value={clientId}
                      onChange={(event) => setClientId(event.target.value)}
                      disabled={isSaving}
                      className={inputClass}
                    >
                      <option value="">{t("selectClient")}</option>
                      {clients.map((client) => (
                        <option key={client.id} value={client.id}>
                          {client.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="quote-valid-until">
                      {t("validUntil")}
                    </label>
                    <input
                      id="quote-valid-until"
                      type="date"
                      value={validUntil}
                      onChange={(event) => setValidUntil(event.target.value)}
                      disabled={isSaving}
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass} htmlFor="quote-title">
                      {t("title")} *
                    </label>
                    <input
                      id="quote-title"
                      required
                      maxLength={200}
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      disabled={isSaving}
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass} htmlFor="quote-description">
                      {t("description")}
                    </label>
                    <textarea
                      id="quote-description"
                      rows={2}
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      disabled={isSaving}
                      className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </section>

                <section className="space-y-4">
                  <div>
                    <h3 className="font-semibold">{t("menus")}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("menusDescription")}
                    </p>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-[1fr_130px_auto]">
                    <select
                      value={selectedMenuId}
                      onChange={(event) => setSelectedMenuId(event.target.value)}
                      disabled={isSaving || menus.length === 0}
                      className={inputClass}
                    >
                      <option value="">{t("selectMenu")}</option>
                      {menus.map((menu) => (
                        <option key={menu.id} value={menu.id}>
                          {menu.name} · {formatPrice(menu.price_per_person)}
                          {t("perPersonSuffix")}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={menuQuantity}
                      onChange={(event) => setMenuQuantity(event.target.value)}
                      aria-label={t("peopleCount")}
                      className={inputClass}
                      disabled={isSaving}
                    />

                    <button
                      type="button"
                      onClick={addMenu}
                      disabled={isSaving || !selectedMenuId}
                      className="mt-1 flex h-10 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-muted disabled:opacity-50"
                    >
                      <Plus className="size-4" />
                      {t("addMenu")}
                    </button>
                  </div>
                </section>

                <section className="space-y-4">
                  <div>
                    <h3 className="font-semibold">{t("productsServices")}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("productsDescription")}
                    </p>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-[1fr_130px_auto]">
                    <select
                      value={selectedProductId}
                      onChange={(event) => setSelectedProductId(event.target.value)}
                      disabled={isSaving || products.length === 0}
                      className={inputClass}
                    >
                      <option value="">{t("selectProduct")}</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} · {formatPrice(product.sale_price)}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={productQuantity}
                      onChange={(event) => setProductQuantity(event.target.value)}
                      aria-label={t("quantity")}
                      className={inputClass}
                      disabled={isSaving}
                    />

                    <button
                      type="button"
                      onClick={addProduct}
                      disabled={isSaving || !selectedProductId}
                      className="mt-1 flex h-10 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-muted disabled:opacity-50"
                    >
                      <Plus className="size-4" />
                      {t("addProduct")}
                    </button>
                  </div>
                </section>

                <section className="space-y-3">
                  <h3 className="font-semibold">{t("customItem")}</h3>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      value={customName}
                      onChange={(event) => setCustomName(event.target.value)}
                      placeholder={t("customName")}
                      className={inputClass}
                      disabled={isSaving}
                    />
                    <input
                      value={customDescription}
                      onChange={(event) => setCustomDescription(event.target.value)}
                      placeholder={t("customDescription")}
                      className={inputClass}
                      disabled={isSaving}
                    />
                    <select
                      value={customUnit}
                      onChange={(event) => setCustomUnit(event.target.value)}
                      className={inputClass}
                      disabled={isSaving}
                    >
                      {units.map((unit) => (
                        <option key={unit} value={unit}>
                          {t(`units.${unit}`)}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={customQuantity}
                        onChange={(event) => setCustomQuantity(event.target.value)}
                        placeholder={t("quantity")}
                        className={inputClass}
                        disabled={isSaving}
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={customPrice}
                        onChange={(event) => setCustomPrice(event.target.value)}
                        placeholder={t("unitPrice")}
                        className={inputClass}
                        disabled={isSaving}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={addCustomItem}
                    disabled={isSaving || !customName.trim()}
                    className="flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-muted disabled:opacity-50"
                  >
                    <Plus className="size-4" />
                    {t("addCustomItem")}
                  </button>
                </section>

                <section className="space-y-3">
                  <h3 className="font-semibold">{t("items")}</h3>

                  {items.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                      {t("noItems")}
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-lg border">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b bg-muted/40 text-muted-foreground">
                            <th className="px-3 py-3 font-medium">{t("item")}</th>
                            <th className="px-3 py-3 font-medium">{t("quantity")}</th>
                            <th className="px-3 py-3 font-medium">{t("unitPrice")}</th>
                            <th className="px-3 py-3 font-medium">{t("total")}</th>
                            <th className="px-3 py-3" />
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item, index) => (
                            <tr key={`${item.product_id ?? item.menu_id ?? "custom"}-${index}`} className="border-b last:border-0">
                              <td className="px-3 py-3">
                                <p className="font-medium">{item.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {item.source === "menu"
                                    ? t("menuPerPerson")
                                    : item.source === "product"
                                      ? t("catalogItem")
                                      : t("custom")}
                                </p>
                              </td>
                              <td className="px-3 py-3">
                                <input
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  value={item.quantity}
                                  onChange={(event) => updateItem(index, "quantity", event.target.value)}
                                  className="h-9 w-24 rounded-md border bg-background px-2"
                                  disabled={isSaving}
                                />
                              </td>
                              <td className="px-3 py-3">
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={item.unit_price}
                                  onChange={(event) => updateItem(index, "unit_price", event.target.value)}
                                  className="h-9 w-28 rounded-md border bg-background px-2"
                                  disabled={isSaving}
                                />
                              </td>
                              <td className="px-3 py-3 font-medium">
                                {formatPrice(Number(item.quantity) * Number(item.unit_price))}
                              </td>
                              <td className="px-3 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => removeItem(index)}
                                  aria-label={t("removeItem")}
                                  title={t("removeItem")}
                                  className="rounded-md p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                  disabled={isSaving}
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className={labelClass}>{t("discount")}</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={discount}
                      onChange={(event) => setDiscount(event.target.value)}
                      className={inputClass}
                      disabled={isSaving}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{t("tax")}</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={tax}
                      onChange={(event) => setTax(event.target.value)}
                      className={inputClass}
                      disabled={isSaving}
                    />
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">{t("subtotal")}</p>
                    <p className="font-medium">{formatPrice(subtotal)}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{t("grandTotal")}</p>
                    <p className="text-xl font-bold">{formatPrice(total)}</p>
                  </div>
                </section>

                <section className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>{t("notes")}</label>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                      disabled={isSaving}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{t("terms")}</label>
                    <textarea
                      rows={3}
                      value={terms}
                      onChange={(event) => setTerms(event.target.value)}
                      className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                      disabled={isSaving}
                    />
                  </div>
                </section>
              </>
            )}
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
              disabled={isSaving || isLoading}
              className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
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
