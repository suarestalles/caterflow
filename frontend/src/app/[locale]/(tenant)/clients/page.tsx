
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  Eye,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import {
  ClientFormModal,
  type Client,
} from "@/components/clients/client-form-modal";
import { apiRequest, ApiError } from "@/lib/api/client";
import { Link } from "@/i18n/navigation";

type ClientListResponse = {
  items: Client[];
  total: number;
  offset: number;
  limit: number;
};

const PAGE_SIZE = 10;

export default function ClientsPage() {
  const t = useTranslations("Clients");

  const [clients, setClients] = useState<Client[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "all">("active");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [processingClientId, setProcessingClientId] =
    useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const fetchClients = useCallback(async () => {
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(PAGE_SIZE),
      status,
    });

    if (search) params.set("search", search);

    return apiRequest<ClientListResponse>(
      `clients/?${params.toString()}`,
    );
  }, [offset, search, status]);

  const loadClients = useCallback(async () => {
    setIsLoading(true);

    try {
      const response = await fetchClients();

      setClients(response.items);
      setTotal(response.total);
      setError("");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("loadError"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchClients, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialClients() {
      try {
        const response = await fetchClients();

        if (!cancelled) {
          setClients(response.items);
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

    void loadInitialClients();

    return () => {
      cancelled = true;
    };
  }, [fetchClients, reloadKey, t]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setIsLoading(true);
      setOffset(0);
      setSearch(searchInput.trim());
      setError("");
      setSuccess("");
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  function handleStatusChange(value: "active" | "inactive" | "all") {
    setIsLoading(true);
    setOffset(0);
    setStatus(value);
    setError("");
    setSuccess("");
  }

  function handleCreate() {
    setSelectedClient(null);
    setIsFormOpen(true);
    setError("");
    setSuccess("");
  }

  function handleEdit(client: Client) {
    setSelectedClient(client);
    setIsFormOpen(true);
    setError("");
    setSuccess("");
  }

  function handleClientSaved() {
    const wasEditing = Boolean(selectedClient);

    setIsFormOpen(false);
    setSelectedClient(null);
    setSuccess(
      wasEditing ? t("updatedSuccess") : t("createdSuccess"),
    );

    setSearchInput("");
    setSearch("");
    setOffset(0);
    setIsLoading(true);

    setReloadKey((current) => current + 1);
  }

  function handleFormClose() {
    setIsFormOpen(false);
    setSelectedClient(null);
  }

  async function handleArchive(client: Client) {
    const confirmed = window.confirm(
      t("confirmArchive", { name: client.name }),
    );

    if (!confirmed) return;

    setProcessingClientId(client.id);
    setError("");
    setSuccess("");

    try {
      await apiRequest<void>(`clients/${client.id}`, {
        method: "DELETE",
      });

      setSuccess(t("archivedSuccess"));

      setIsLoading(true);

      if (clients.length === 1 && offset > 0) {
        setOffset((current) => Math.max(0, current - PAGE_SIZE));
      } else {
        await loadClients();
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("archiveError"),
      );
    } finally {
      setProcessingClientId(null);
    }
  }

  async function handleRestore(client: Client) {
    setProcessingClientId(client.id);
    setError("");
    setSuccess("");

    try {
      await apiRequest<Client>(`clients/${client.id}/restore`, {
        method: "POST",
      });

      setSuccess(t("restoredSuccess"));

      setIsLoading(true);

      if (clients.length === 1 && offset > 0) {
        setOffset((current) => Math.max(0, current - PAGE_SIZE));
      } else {
        await loadClients();
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("restoreError"),
      );
    } finally {
      setProcessingClientId(null);
    }
  }

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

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
            <h3 className="font-semibold">{t("registeredClients")}</h3>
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
              onClick={() => {
                setError("");
                void loadClients();
              }}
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

        <div className="flex flex-row gap-2">
          <div className="w-full relative mb-5">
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
            value={status}
            onChange={(event) =>
              handleStatusChange(
                event.target.value as "active" | "inactive" | "all",
              )
            }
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
                <th className="px-3 py-3 font-medium">{t("contact")}</th>
                <th className="px-3 py-3 font-medium">{t("location")}</th>
                <th className="px-3 py-3 font-medium">{t("createdAt")}</th>
                <th className="px-3 py-3 text-right font-medium">
                  {t("actions")}
                </th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-10 text-center text-muted-foreground"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="size-4 animate-spin" />
                      {t("loading")}
                    </span>
                  </td>
                </tr>
              ) : clients.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-12 text-center"
                  >
                    <Users className="mx-auto mb-3 size-8 text-muted-foreground/50" />
                    <p className="font-medium">{t("empty")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("emptyDescription")}
                    </p>
                  </td>
                </tr>
              ) : (
                clients.map((client) => {
                  const isProcessing =
                    processingClientId === client.id;

                  return (
                    <tr
                      key={client.id}
                      className="border-b last:border-0"
                    >
                      <td className="px-3 py-4">
                        <p className="font-medium">{client.name}</p>

                        {client.contact_person && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {client.contact_person}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-4">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                          {client.client_type === "company"
                            ? t("company")
                            : t("individual")}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <div className="space-y-1">
                          {client.email && <p>{client.email}</p>}

                          {client.phone && (
                            <p className="text-muted-foreground">
                              {client.phone}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-4 text-muted-foreground">
                        {[client.city, client.province]
                          .filter(Boolean)
                          .join(", ") || "—"}
                      </td>

                      <td className="px-3 py-4 text-muted-foreground">
                        {new Intl.DateTimeFormat(undefined, {
                          dateStyle: "medium",
                        }).format(new Date(client.created_at))}
                      </td>
                        <td className="px-3 py-4">
                          <div className="flex justify-end gap-2">
                            <Link
                              href={`/clients/${client.id}`}
                              title={t("viewDetails")}
                              aria-label={t("viewDetails")}
                              className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted"
                            >
                              <Eye className="size-4" />
                            </Link>

                            {client.archived_at ? (
                              <button
                                type="button"
                                onClick={() => void handleRestore(client)}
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
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleEdit(client)}
                                  disabled={isProcessing}
                                  title={t("edit")}
                                  aria-label={t("edit")}
                                  className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
                                >
                                  <Pencil className="size-4" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => void handleArchive(client)}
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
            {t("page", {
              current: currentPage,
              total: totalPages,
            })}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={offset === 0 || isLoading}
              onClick={() => {
                setIsLoading(true);
                setOffset((value) => value + PAGE_SIZE);
              }}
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
        <ClientFormModal
          client={selectedClient}
          onClose={handleFormClose}
          onSuccess={handleClientSaved}
        />
      )}
    </AppShell>
  );
}
