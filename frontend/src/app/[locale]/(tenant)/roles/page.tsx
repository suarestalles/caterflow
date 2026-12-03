
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Shield,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import { apiRequest, ApiError } from "@/lib/api/client";

type Role = {
  id: string;
  name: string;
  description: string | null;
  is_system: boolean;
};

type RoleForm = {
  name: string;
  description: string;
};

type RolePermission = {
  code: string;
  module: string;
  description: string;
  enabled: boolean;
};

type RolePermissionsResponse = {
  role_id: string;
  role_name: string;
  is_system: boolean;
  permissions: RolePermission[];
};

export default function RolesPage() {
  const t = useTranslations("Roles");

  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [permissionsRole, setPermissionsRole] = useState<Role | null>(null);
  const [permissions, setPermissions] = useState<RolePermission[]>([]);
  const [isPermissionsLoading, setIsPermissionsLoading] = useState(false);
  const [isPermissionsSaving, setIsPermissionsSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [form, setForm] = useState<RoleForm>({
    name: "",
    description: "",
  });

  const fetchRoles = useCallback(async () => {
    return apiRequest<Role[]>("roles/");
  }, []);

  const loadRoles = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await fetchRoles();
      setRoles(response);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("loadError"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchRoles, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialRoles() {
      try {
        const response = await fetchRoles();

        if (!cancelled) {
          setRoles(response);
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

    void loadInitialRoles();

    return () => {
      cancelled = true;
    };
  }, [fetchRoles, t]);

  function openCreateModal() {
    setEditingRole(null);
    setForm({ name: "", description: "" });
    setError("");
    setSuccess("");
    setIsModalOpen(true);
  }

  function openEditModal(role: Role) {
    setEditingRole(role);
    setForm({
      name: role.name,
      description: role.description ?? "",
    });
    setError("");
    setSuccess("");
    setIsModalOpen(true);
  }

  function closeModal() {
    if (isSaving) return;

    setIsModalOpen(false);
    setEditingRole(null);
    setForm({ name: "", description: "" });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = form.name.trim();

    if (name.length < 2) {
      setError(t("invalidName"));
      return;
    }

    setIsSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      name,
      description: form.description.trim() || null,
    };

    try {
      if (editingRole) {
        await apiRequest<Role>(`roles/${editingRole.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });

        setSuccess(t("updated"));
      } else {
        await apiRequest<Role>("roles/", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setSuccess(t("created"));
      }

      setIsModalOpen(false);
      setEditingRole(null);
      setForm({ name: "", description: "" });

      await loadRoles();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : editingRole
            ? t("updateError")
            : t("createError"),
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(role: Role) {
    const confirmed = window.confirm(
      t("confirmDelete", { name: role.name }),
    );

    if (!confirmed) return;

    setProcessingId(role.id);
    setError("");
    setSuccess("");

    try {
      await apiRequest<void>(`roles/${role.id}`, {
        method: "DELETE",
      });

      setSuccess(t("deleted"));
      await loadRoles();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("deleteError"),
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function openPermissionsModal(role: Role) {
    setPermissionsRole(role);
    setPermissions([]);
    setError("");
    setIsPermissionsLoading(true);
  
    try {
      const response = await apiRequest<RolePermissionsResponse>(
        `roles/${role.id}/permissions`,
      );
  
      setPermissions(response.permissions);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("permissionsLoadError"),
      );
      setPermissionsRole(null);
    } finally {
      setIsPermissionsLoading(false);
    }
  }
  
  function closePermissionsModal() {
    if (isPermissionsSaving) return;
  
    setPermissionsRole(null);
    setPermissions([]);
  }
  
  function togglePermission(code: string) {
    setPermissions((current) =>
      current.map((permission) =>
        permission.code === code
          ? { ...permission, enabled: !permission.enabled }
          : permission,
      ),
    );
  }
  
  async function savePermissions() {
    if (!permissionsRole || permissionsRole.name === "Owner") return;
  
    setIsPermissionsSaving(true);
    setError("");
    setSuccess("");
  
    try {
      await apiRequest<RolePermissionsResponse>(
        `roles/${permissionsRole.id}/permissions`,
        {
          method: "PUT",
          body: JSON.stringify({
            permission_codes: permissions
              .filter((permission) => permission.enabled)
              .map((permission) => permission.code),
          }),
        },
      );
  
      setSuccess(t("permissionsUpdated"));
      closePermissionsModal();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t("permissionsSaveError"),
      );
    } finally {
      setIsPermissionsSaving(false);
    }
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
            <h3 className="font-semibold">{t("listTitle")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("total", { count: roles.length })}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              <Plus className="size-4" />
              {t("newRole")}
            </button>

            <button
              type="button"
              onClick={() => void loadRoles()}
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

        {error && !isModalOpen && (
          <div
            role="alert"
            className="mb-5 flex items-start justify-between gap-3 rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label={t("close")}
            >
              <X className="size-4" />
            </button>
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
                <th className="px-3 py-3 font-medium">
                  {t("descriptionColumn")}
                </th>
                <th className="px-3 py-3 font-medium">{t("type")}</th>
                <th className="px-3 py-3 text-right font-medium">
                  {t("actions")}
                </th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-10 text-center text-muted-foreground"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="size-4 animate-spin" />
                      {t("loading")}
                    </span>
                  </td>
                </tr>
              ) : roles.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 py-12 text-center">
                    <Shield className="mx-auto mb-3 size-8 text-muted-foreground/50" />
                    <p className="font-medium">{t("empty")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("emptyDescription")}
                    </p>
                  </td>
                </tr>
              ) : (
                roles.map((role) => {
                  const isProcessing = processingId === role.id;

                  return (
                    <tr key={role.id} className="border-b last:border-0">
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-2">
                          <Shield className="size-4 text-muted-foreground" />
                          <span className="font-medium">{role.name}</span>
                        </div>
                      </td>

                      <td className="px-3 py-4 text-muted-foreground">
                        {role.description || "—"}
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            role.is_system
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {role.is_system ? t("system") : t("custom")}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => void openPermissionsModal(role)}
                                disabled={isProcessing}
                                title={t("managePermissions")}
                                aria-label={t("manageRolePermissions", {
                                    name: role.name,
                                })}
                                className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
                            >
                                <KeyRound className="size-4" />
                            </button>
                          {!role.is_system && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(role)}
                                disabled={isProcessing}
                                title={t("edit")}
                                aria-label={t("editRole", {
                                  name: role.name,
                                })}
                                className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
                              >
                                <Pencil className="size-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleDelete(role)}
                                disabled={isProcessing}
                                title={t("delete")}
                                aria-label={t("deleteRole", {
                                  name: role.name,
                                })}
                                className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                              >
                                {isProcessing ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <Trash2 className="size-4" />
                                )}
                              </button>
                            </>
                          )}

                          {role.is_system && (
                            <span className="px-2 text-xs text-muted-foreground">
                              {t("protected")}
                            </span>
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
      </section>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-modal-title"
            className="w-full max-w-lg rounded-xl border bg-card p-6 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h3
                  id="role-modal-title"
                  className="text-lg font-semibold"
                >
                  {editingRole ? t("editTitle") : t("createTitle")}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {editingRole
                    ? t("editDescription")
                    : t("createDescription")}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={isSaving}
                aria-label={t("close")}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted disabled:opacity-50"
              >
                <X className="size-5" />
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="role-name"
                  className="mb-1.5 block text-sm font-medium"
                >
                  {t("name")}
                </label>
                <input
                  id="role-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder={t("namePlaceholder")}
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="role-description"
                  className="mb-1.5 block text-sm font-medium"
                >
                  {t("descriptionColumn")}
                </label>
                <textarea
                  id="role-description"
                  rows={3}
                  maxLength={255}
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder={t("descriptionPlaceholder")}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSaving}
                  className="h-10 rounded-md border px-4 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
                >
                  {t("cancel")}
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
                >
                  {isSaving && (
                    <Loader2 className="size-4 animate-spin" />
                  )}
                  {isSaving
                    ? t("saving")
                    : editingRole
                      ? t("saveChanges")
                      : t("createRole")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {permissionsRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="permissions-modal-title"
            className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border bg-card shadow-xl"
            >
            <div className="flex items-start justify-between gap-4 border-b p-6">
                <div>
                <h3
                    id="permissions-modal-title"
                    className="text-lg font-semibold"
                >
                    {t("permissionsTitle", {
                    name: permissionsRole.name,
                    })}
                </h3>

                <p className="mt-1 text-sm text-muted-foreground">
                    {t("permissionsDescription")}
                </p>
                </div>

                <button
                type="button"
                onClick={closePermissionsModal}
                disabled={isPermissionsSaving}
                aria-label={t("close")}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted disabled:opacity-50"
                >
                <X className="size-5" />
                </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-6">
                {permissionsRole.name === "Owner" && (
                <div className="rounded-md bg-primary/10 p-3 text-sm text-primary">
                    {t("ownerPermissionsProtected")}
                </div>
                )}

                {isPermissionsLoading ? (
                <div className="flex justify-center py-10">
                    <Loader2 className="size-6 animate-spin text-muted-foreground" />
                </div>
                ) : permissions.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                    {t("noPermissions")}
                </p>
                ) : (
                permissions.map((permission) => (
                    <label
                    key={permission.code}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition hover:bg-muted/50"
                    >
                    <input
                        type="checkbox"
                        checked={permission.enabled}
                        disabled={
                        permissionsRole.name === "Owner" ||
                        isPermissionsSaving
                        }
                        onChange={() => togglePermission(permission.code)}
                        className="mt-1 size-4 accent-primary"
                    />

                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">
                        {permission.description}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                        {permission.module} · {permission.code}
                        </p>
                    </div>
                    </label>
                ))
                )}
            </div>

            <div className="flex justify-end gap-2 border-t p-6">
                <button
                type="button"
                onClick={closePermissionsModal}
                disabled={isPermissionsSaving}
                className="h-10 rounded-md border px-4 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
                >
                {t("close")}
                </button>

                {permissionsRole.name !== "Owner" && (
                <button
                    type="button"
                    onClick={() => void savePermissions()}
                    disabled={
                    isPermissionsLoading ||
                    isPermissionsSaving ||
                    permissions.length === 0
                    }
                    className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
                >
                    {isPermissionsSaving && (
                    <Loader2 className="size-4 animate-spin" />
                    )}
                    {isPermissionsSaving
                    ? t("saving")
                    : t("saveChanges")}
                </button>
                )}
            </div>
            </div>
        </div>
        )}
    </AppShell>
  );
}
