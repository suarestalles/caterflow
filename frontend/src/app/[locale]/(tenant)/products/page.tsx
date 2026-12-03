
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import {
  ProductFormModal,
  type Product,
  type ProductCategory,
  type ProductType,
} from "@/components/products/product-form-modal";
import { apiRequest, ApiError } from "@/lib/api/client";

type ListResponse<T> = {
  items: T[];
  total: number;
  offset: number;
  limit: number;
};

const PAGE_SIZE = 10;

export default function ProductsPage() {
  const t = useTranslations("Products");

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState<"all" | ProductType>("all");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "all">("active");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const fetchCategories = useCallback(async () => {
    const response = await apiRequest<ListResponse<ProductCategory>>(
      "product-categories/?offset=0&limit=100",
    );

    return response.items;
  }, []);

  const fetchProducts = useCallback(async () => {
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(PAGE_SIZE),
      status,
    });

    if (search) params.set("search", search);
    if (type !== "all") params.set("type", type);
    if (categoryId) params.set("category_id", categoryId);

    return apiRequest<ListResponse<Product>>(
      `products/?${params.toString()}`,
    );
  }, [offset, search, type, categoryId, status]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialCategories() {
      try {
        const nextCategories = await fetchCategories();

        if (!cancelled) {
          setCategories(nextCategories);
        }
      } catch {
        if (!cancelled) {
          setError(t("categoriesLoadError"));
        }
      }
    }

    void loadInitialCategories();

    return () => {
      cancelled = true;
    };
  }, [fetchCategories, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialProducts() {
      try {
        const response = await fetchProducts();

        if (!cancelled) {
          setProducts(response.items);
          setTotal(response.total);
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

    void loadInitialProducts();

    return () => {
      cancelled = true;
    };
  }, [fetchProducts, reloadKey, t]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setOffset(0);
      setSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  function handleCreate() {
    setSelectedProduct(null);
    setIsFormOpen(true);
    setError("");
    setSuccess("");
  }

  function handleEdit(product: Product) {
    setSelectedProduct(product);
    setIsFormOpen(true);
    setError("");
    setSuccess("");
  }

  function handleSaved() {
    const wasEditing = Boolean(selectedProduct);

    setIsFormOpen(false);
    setSelectedProduct(null);
    setSuccess(wasEditing ? t("updatedSuccess") : t("createdSuccess"));
    setReloadKey((current) => current + 1);
  }

  async function handleArchive(product: Product) {
    if (!window.confirm(t("confirmArchive", { name: product.name }))) {
      return;
    }

    setProcessingId(product.id);
    setError("");
    setSuccess("");

    try {
      await apiRequest<Product>(`products/${product.id}/archive`, {
        method: "POST",
      });

      setSuccess(t("archivedSuccess"));

      if (products.length === 1 && offset > 0) {
        setOffset((current) => Math.max(0, current - PAGE_SIZE));
      } else {
        setReloadKey((current) => current + 1);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("archiveError"),
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleRestore(product: Product) {
    setProcessingId(product.id);
    setError("");
    setSuccess("");

    try {
      await apiRequest<Product>(`products/${product.id}/restore`, {
        method: "POST",
      });

      setSuccess(t("restoredSuccess"));

      if (products.length === 1 && offset > 0) {
        setOffset((current) => Math.max(0, current - PAGE_SIZE));
      } else {
        setReloadKey((current) => current + 1);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("restoreError"),
      );
    } finally {
      setProcessingId(null);
    }
  }

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function formatPrice(value: string | number) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "EUR",
    }).format(Number(value));
  }

  return (
    <AppShell>
      <div className="mb-8">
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

      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold">{t("registered")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("total", { count: total })}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCreate}
              className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              <Plus className="size-4" />
              {t("create")}
            </button>

            <button
              type="button"
              onClick={() => setReloadKey((current) => current + 1)}
              disabled={isLoading}
              title={t("refresh")}
              aria-label={t("refresh")}
              className="flex size-10 items-center justify-center rounded-md border transition hover:bg-muted disabled:opacity-50"
            >
              <RefreshCw
                className={`size-4 ${isLoading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>

        <div className="mb-5 grid gap-2 sm:grid-cols-[1fr_160px_180px_160px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <select
            value={type}
            onChange={(event) => {
              setOffset(0);
              setType(event.target.value as "all" | ProductType);
            }}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">{t("allTypes")}</option>
            <option value="product">{t("productType")}</option>
            <option value="service">{t("serviceType")}</option>
          </select>

          <select
            value={categoryId}
            onChange={(event) => {
              setOffset(0);
              setCategoryId(event.target.value);
            }}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">{t("allCategories")}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(event) => {
              setOffset(0);
              setStatus(event.target.value as "active" | "inactive" | "all");
              setSuccess("");
            }}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="active">{t("active")}</option>
            <option value="inactive">{t("inactive")}</option>
            <option value="all">{t("all")}</option>
          </select>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 rounded-md bg-green-500/10 p-3 text-sm text-green-700"
          >
            {success}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="px-3 py-3 font-medium">{t("name")}</th>
                <th className="px-3 py-3 font-medium">{t("type")}</th>
                <th className="px-3 py-3 font-medium">{t("category")}</th>
                <th className="px-3 py-3 font-medium">{t("sku")}</th>
                <th className="px-3 py-3 text-right font-medium">{t("salePrice")}</th>
                <th className="px-3 py-3 text-right font-medium">{t("costPrice")}</th>
                <th className="px-3 py-3 text-right font-medium">{t("actions")}</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-3 py-10 text-center text-muted-foreground">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="size-4 animate-spin" />
                      {t("loading")}
                    </span>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-12 text-center">
                    <Package className="mx-auto mb-3 size-8 text-muted-foreground/50" />
                    <p className="font-medium">{t("empty")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("emptyDescription")}
                    </p>
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const isProcessing = processingId === product.id;
                  const category = categories.find(
                    (item) => item.id === product.category_id,
                  );

                  return (
                    <tr key={product.id} className="border-b last:border-0">
                      <td className="px-3 py-4">
                        <p className="font-medium">{product.name}</p>
                        {product.description && (
                          <p className="mt-1 max-w-xs truncate text-xs text-muted-foreground">
                            {product.description}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-4">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                          {product.type === "product"
                            ? t("productType")
                            : t("serviceType")}
                        </span>
                      </td>

                      <td className="px-3 py-4 text-muted-foreground">
                        {category?.name ?? "—"}
                      </td>

                      <td className="px-3 py-4 text-muted-foreground">
                        {product.sku || "—"}
                      </td>

                      <td className="px-3 py-4 text-right tabular-nums">
                        {formatPrice(product.sale_price)}
                      </td>

                      <td className="px-3 py-4 text-right tabular-nums text-muted-foreground">
                        {formatPrice(product.cost_price)}
                      </td>

                      <td className="px-3 py-4">
                        <div className="flex justify-end gap-2">
                          {product.is_active ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleEdit(product)}
                                disabled={isProcessing}
                                title={t("edit")}
                                aria-label={t("edit")}
                                className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
                              >
                                <Pencil className="size-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleArchive(product)}
                                disabled={isProcessing}
                                title={t("archive")}
                                aria-label={t("archive")}
                                className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                              >
                                {isProcessing ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <Archive className="size-4" />
                                )}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleRestore(product)}
                              disabled={isProcessing}
                              title={t("restore")}
                              aria-label={t("restore")}
                              className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:border-primary/30 hover:bg-primary/10 hover:text-primary disabled:opacity-50"
                            >
                              {isProcessing ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <RotateCcw className="size-4" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p className="text-sm text-muted-foreground">
            {t("page", { current: currentPage, total: totalPages })}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={offset === 0 || isLoading}
              onClick={() => setOffset((value) => Math.max(0, value - PAGE_SIZE))}
              className="rounded-md border px-3 py-2 text-sm disabled:opacity-40"
            >
              {t("previous")}
            </button>

            <button
              type="button"
              disabled={offset + PAGE_SIZE >= total || isLoading}
              onClick={() => setOffset((value) => value + PAGE_SIZE)}
              className="rounded-md border px-3 py-2 text-sm disabled:opacity-40"
            >
              {t("next")}
            </button>
          </div>
        </footer>
      </section>

      {isFormOpen && (
        <ProductFormModal
          product={selectedProduct}
          categories={categories}
          onClose={() => {
            setIsFormOpen(false);
            setSelectedProduct(null);
          }}
          onSuccess={handleSaved}
        />
      )}
    </AppShell>
  );
}
