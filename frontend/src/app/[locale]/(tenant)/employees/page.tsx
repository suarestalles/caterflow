
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  BriefcaseBusiness,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import {
  EmployeeFormModal,
  type Employee,
} from "@/components/employees/employee-form-modal";
import { apiRequest, ApiError } from "@/lib/api/client";

type EmployeeListResponse = {
  items: Employee[];
  total: number;
  offset: number;
  limit: number;
};

const PAGE_SIZE = 10;

function formatPrice(value: string | number | null) {
  if (value === null) return "—";

  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "EUR",
  }).format(Number(value));
}

export default function EmployeesPage() {
  const t = useTranslations("Employees");

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "all">("active");
  const [employmentType, setEmploymentType] = useState<"all" | "employee" | "freelancer">("all");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] =
    useState<Employee | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const fetchEmployees = useCallback(async () => {
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(PAGE_SIZE),
      status,
      employment_type: employmentType,
    });

    if (search) params.set("search", search);

    return apiRequest<EmployeeListResponse>(
      `employees/?${params.toString()}`,
    );
  }, [offset, search, status, employmentType]);

  const loadEmployees = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await fetchEmployees();

      setEmployees(response.items);
      setTotal(response.total);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("loadError"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchEmployees, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialEmployees() {
      try {
        const response = await fetchEmployees();

        if (!cancelled) {
          setEmployees(response.items);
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

    void loadInitialEmployees();

    return () => {
      cancelled = true;
    };
  }, [fetchEmployees, reloadKey, t]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setIsLoading(true);
      setOffset(0);
      setSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  function handleCreate() {
    setSelectedEmployee(null);
    setIsFormOpen(true);
    setError("");
    setSuccess("");
  }

  function handleEdit(employee: Employee) {
    setSelectedEmployee(employee);
    setIsFormOpen(true);
    setError("");
    setSuccess("");
  }

  function handleSaved() {
    const wasEditing = Boolean(selectedEmployee);

    setIsFormOpen(false);
    setSelectedEmployee(null);
    setSuccess(
      wasEditing ? t("updatedSuccess") : t("createdSuccess"),
    );

    setSearchInput("");
    setSearch("");
    setOffset(0);
    setIsLoading(true);
    setReloadKey((current) => current + 1);
  }

  async function handleArchive(employee: Employee) {
    const confirmed = window.confirm(
      t("confirmArchive", { name: employee.name }),
    );

    if (!confirmed) return;

    setProcessingId(employee.id);
    setError("");
    setSuccess("");

    try {
      await apiRequest<void>(`employees/${employee.id}`, {
        method: "DELETE",
      });

      setSuccess(t("archivedSuccess"));
      setIsLoading(true);

      if (employees.length === 1 && offset > 0) {
        setOffset((current) => Math.max(0, current - PAGE_SIZE));
      } else {
        await loadEmployees();
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("archiveError"),
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleRestore(employee: Employee) {
    const confirmed = window.confirm(
      `Deseja reativar ${employee.name}?`,
    );

    if (!confirmed) return;

    setProcessingId(employee.id);
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `employees/${employee.id}/restore`,
        { method: "POST" },
      );

      setSuccess(t("restoredSuccess"));
      await loadEmployees();
    } catch {
      setError(t("restoreError"));
    } finally {
      setProcessingId(null);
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
            <h3 className="font-semibold">{t("registeredEmployees")}</h3>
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
              onClick={() => void loadEmployees()}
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
                onChange={(event) => {
                  setIsLoading(true);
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

            <select
                value={employmentType}
                onChange={(event) => {
                  setIsLoading(true);
                  setOffset(0);
                  setEmploymentType(
                    event.target.value as "all" | "employee" | "freelancer",
                  );
                }}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            >
                <option value="all">{t("allEmploymentTypes")}</option>
                <option value="employee">{t("employeeType")}</option>
                <option value="freelancer">{t("freelancerType")}</option>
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
                <th className="px-3 py-3 font-medium">{t("employmentType")}</th>
                <th className="px-3 py-3 font-medium">{t("contact")}</th>
                <th className="px-3 py-3 font-medium">{t("compensation")}</th>
                <th className="px-3 py-3 text-right font-medium">{t("actions")}</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-3 py-10 text-center text-muted-foreground"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="size-4 animate-spin" />
                      {t("loading")}
                    </span>
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-12 text-center">
                    <BriefcaseBusiness className="mx-auto mb-3 size-8 text-muted-foreground/50" />
                    <p className="font-medium">{t("empty")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("emptyDescription")}
                    </p>
                  </td>
                </tr>
              ) : (
                employees.map((employee) => {
                  const isProcessing = processingId === employee.id;

                  return (
                    <tr key={employee.id} className="border-b last:border-0">
                      <td className="px-3 py-4">
                        <p className="font-medium">{employee.name}</p>
                        {employee.position && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {employee.position}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-4">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                          {employee.employment_type === "employee"
                            ? t("employeeType")
                            : t("freelancerType")}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <div className="space-y-1">
                          {employee.email && <p>{employee.email}</p>}
                          {employee.phone && (
                            <p className="text-muted-foreground">
                              {employee.phone}
                            </p>
                          )}
                          {!employee.email && !employee.phone && "—"}
                        </div>
                      </td>

                      <td className="px-3 py-4">
                        {employee.default_compensation_rate !== null ? (
                          <div>
                            <p className="font-medium tabular-nums">
                              {formatPrice(employee.default_compensation_rate)}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {employee.default_compensation_type === "hourly"
                                ? t("hourly")
                                : t("fixed")}
                            </p>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>

                      <td className="px-3 py-4">
                        {employee.archived_at ? (
                            <button
                                onClick={() => handleRestore(employee)}
                                type="button"
                                disabled={isProcessing}
                                title={t("restore")}
                                aria-label={t("restore")}
                                className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
                            >
                                {isProcessing ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <RotateCcw className="size-4" />
                                )}
                            </button>
                            ) : (
                                <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleEdit(employee)}
                                    disabled={isProcessing}
                                    title={t("edit")}
                                    aria-label={t("edit")}
                                    className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
                                >
                                    <Pencil className="size-4" />
                                </button>

                                <button
                                    type="button"
                                    onClick={() => void handleArchive(employee)}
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
                            </div>
                        )}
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
              onClick={() => {
                setIsLoading(true);
                setOffset((value) => Math.max(0, value - PAGE_SIZE));
              }}
              className="rounded-md border px-3 py-2 text-sm disabled:opacity-40"
            >
              {t("previous")}
            </button>

            <button
              type="button"
              disabled={offset + PAGE_SIZE >= total || isLoading}
              onClick={() => {
                setIsLoading(true);
                setOffset((value) => value + PAGE_SIZE);
              }}
              className="rounded-md border px-3 py-2 text-sm disabled:opacity-40"
            >
              {t("next")}
            </button>
          </div>
        </footer>
      </section>

      {isFormOpen && (
        <EmployeeFormModal
          employee={selectedEmployee}
          onClose={() => {
            setIsFormOpen(false);
            setSelectedEmployee(null);
          }}
          onSuccess={handleSaved}
        />
      )}
    </AppShell>
  );
}
