
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { apiRequest, ApiError } from "@/lib/api/client";

type Product = {
  id: string;
  name: string;
  type: "product" | "service";
  unit: string;
  sale_price: string | number;
  is_active: boolean;
};

type MenuItem = {
  id?: string;
  product_id: string;
  quantity_per_person: string | number;
  position: number;
  product: Product;
};

export type Menu = {
  id: string;
  name: string;
  description: string | null;
  price_per_person: string | number;
  is_active: boolean;
  items: MenuItem[];
};

type MenuFormItem = {
  product_id: string;
  quantity_per_person: string;
};

type MenuFormModalProps = {
  menu?: Menu | null;
  onClose: () => void;
  onSuccess: () => void;
};

type ProductListResponse = {
  items: Product[];
  total: number;
  offset: number;
  limit: number;
};

const inputClass =
  "mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary";

const labelClass = "mb-1.5 block text-sm font-medium";

export function MenuFormModal({
  menu,
  onClose,
  onSuccess,
}: MenuFormModalProps) {
  const t = useTranslations("Menus");
  const isEditing = Boolean(menu);

  const [name, setName] = useState(menu?.name ?? "");
  const [description, setDescription] = useState(
    menu?.description ?? "",
  );
  const [pricePerPerson, setPricePerPerson] = useState(
    String(menu?.price_per_person ?? "0.00"),
  );

  const [products, setProducts] = useState<Product[]>([]);
  const [items, setItems] = useState<MenuFormItem[]>(
    menu?.items.map((item) => ({
      product_id: item.product_id,
      quantity_per_person: String(item.quantity_per_person),
    })) ?? [],
  );

  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantityPerPerson, setQuantityPerPerson] = useState("1");
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      setIsLoadingProducts(true);

      try {
        const response = await apiRequest<ProductListResponse>(
          "products/?offset=0&limit=100&status=active",
        );

        if (!cancelled) {
          setProducts(response.items);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : t("productsLoadError"),
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingProducts(false);
        }
      }
    }

    void loadProducts();

    return () => {
      cancelled = true;
    };
  }, [t]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSaving) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  const availableProducts = products.filter(
    (product) =>
      !items.some((item) => item.product_id === product.id),
  );

  function handleAddItem() {
    if (!selectedProductId) return;

    const quantity = Number(quantityPerPerson);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError(t("invalidQuantity"));
      return;
    }

    setItems((current) => [
      ...current,
      {
        product_id: selectedProductId,
        quantity_per_person: String(quantity),
      },
    ]);

    setSelectedProductId("");
    setQuantityPerPerson("1");
    setError("");
  }

  function handleRemoveItem(productId: string) {
    setItems((current) =>
      current.filter((item) => item.product_id !== productId),
    );
  }

  function handleQuantityChange(
    productId: string,
    value: string,
  ) {
    setItems((current) =>
      current.map((item) =>
        item.product_id === productId
          ? { ...item, quantity_per_person: value }
          : item,
      ),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!name.trim()) {
      setError(t("nameRequired"));
      return;
    }

    const price = Number(pricePerPerson);

    if (!Number.isFinite(price) || price < 0) {
      setError(t("invalidPrice"));
      return;
    }

    if (items.length === 0) {
      setError(t("itemsRequired"));
      return;
    }

    const invalidQuantity = items.some((item) => {
      const quantity = Number(item.quantity_per_person);
      return (
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        !Number.isInteger(quantity * 1000)
      );
    });

    if (invalidQuantity) {
      setError(t("invalidQuantity"));
      return;
    }

    setIsSaving(true);

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      price_per_person: price,
    };

    const itemsPayload = items.map((item, index) => ({
      product_id: item.product_id,
      quantity_per_person: Number(item.quantity_per_person),
      position: index,
    }));

    try {
      if (menu) {
        await apiRequest<Menu>(`menus/${menu.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });

        await apiRequest<Menu>(`menus/${menu.id}/items`, {
          method: "PUT",
          body: JSON.stringify({ items: itemsPayload }),
        });
      } else {
        await apiRequest<Menu>("menus/", {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            items: itemsPayload,
          }),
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

  function formatPrice(value: string | number) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "EUR",
    }).format(Number(value));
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
        aria-labelledby="menu-form-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border bg-card shadow-xl"
      >
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 id="menu-form-title" className="text-lg font-semibold">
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
                <label htmlFor="menu-name" className={labelClass}>
                  {t("name")} *
                </label>
                <input
                  id="menu-name"
                  required
                  maxLength={200}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  disabled={isSaving}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="menu-description" className={labelClass}>
                  {t("description")}
                </label>
                <textarea
                  id="menu-description"
                  rows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  disabled={isSaving}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label htmlFor="menu-price" className={labelClass}>
                  {t("pricePerPerson")} *
                </label>
                <input
                  id="menu-price"
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={pricePerPerson}
                  onChange={(event) =>
                    setPricePerPerson(event.target.value)
                  }
                  disabled={isSaving}
                  className={inputClass}
                />
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <h3 className="font-semibold">{t("items")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("itemsDescription")}
                </p>
              </div>

              {isLoadingProducts ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  {t("loadingProducts")}
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-[1fr_130px_auto]">
                  <select
                    value={selectedProductId}
                    onChange={(event) =>
                      setSelectedProductId(event.target.value)
                    }
                    disabled={isSaving || availableProducts.length === 0}
                    className={inputClass}
                  >
                    <option value="">{t("selectProduct")}</option>
                    {availableProducts.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} ·{" "}
                        {product.type === "service"
                          ? t("service")
                          : t("product")}
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    value={quantityPerPerson}
                    onChange={(event) =>
                      setQuantityPerPerson(event.target.value)
                    }
                    disabled={isSaving}
                    aria-label={t("quantityPerPerson")}
                    className={inputClass}
                  />

                  <button
                    type="button"
                    onClick={handleAddItem}
                    disabled={
                      isSaving ||
                      !selectedProductId ||
                      !quantityPerPerson
                    }
                    className="mt-1 flex h-10 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
                  >
                    <Plus className="size-4" />
                    {t("addItem")}
                  </button>
                </div>
              )}

              {items.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  {t("noItems")}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40 text-muted-foreground">
                        <th className="px-3 py-3 font-medium">
                          {t("product")}
                        </th>
                        <th className="px-3 py-3 font-medium">
                          {t("unitPrice")}
                        </th>
                        <th className="px-3 py-3 font-medium">
                          {t("quantityPerPerson")}
                        </th>
                        <th className="px-3 py-3" />
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item) => {
                        const product = products.find(
                          (entry) => entry.id === item.product_id,
                        ) ?? menu?.items.find(
                          (entry) => entry.product_id === item.product_id,
                        )?.product;

                        return (
                          <tr
                            key={item.product_id}
                            className="border-b last:border-0"
                          >
                            <td className="px-3 py-3">
                              <p className="font-medium">
                                {product?.name ?? "—"}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {product?.unit ?? ""}
                              </p>
                            </td>
                            <td className="px-3 py-3 text-muted-foreground">
                              {product
                                ? formatPrice(product.sale_price)
                                : "—"}
                            </td>
                            <td className="px-3 py-3">
                              <input
                                type="number"
                                min="0.001"
                                max="9999999"
                                step="0.001"
                                value={item.quantity_per_person}
                                onChange={(event) =>
                                  handleQuantityChange(
                                    item.product_id,
                                    event.target.value,
                                  )
                                }
                                disabled={isSaving}
                                className="h-9 w-28 rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                              />
                            </td>
                            <td className="px-3 py-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveItem(item.product_id)
                                }
                                disabled={isSaving}
                                title={t("removeItem")}
                                aria-label={t("removeItem")}
                                className="rounded-md p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                              >
                                <X className="size-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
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
              disabled={isSaving || isLoadingProducts}
              className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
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
