
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  MailPlus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { AppShell } from "@/components/layout/app-shell";
import { apiRequest, ApiError } from "@/lib/api/client";

type TenantUser = {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  must_change_password: boolean;
  role_id: string;
  role_name: string;
  joined_at: string;
};

type UserListResponse = {
  items: TenantUser[];
  total: number;
  offset: number;
  limit: number;
};

type Role = {
  id: string;
  name: string;
  description: string | null;
  is_system: boolean;
};

type InvitationResponse = {
  email: string;
  invitation_token: string;
  expires_at: string;
};

type CreateUserResponse = TenantUser & {
  account_created: boolean;
  temporary_password: string | null;
};

type TemporaryPasswordResetResponse = {
  membership_id: string;
  temporary_password: string;
  must_change_password: boolean;
};

const PAGE_SIZE = 10;

export default function UsersPage() {
  const t = useTranslations("Users");

  const [users, setUsers] = useState<TenantUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [processingId, setProcessingId] = useState<string | null>(null);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRoleId, setInviteRoleId] = useState("");
  const [isInviting, setIsInviting] = useState(false);
  const [invitation, setInvitation] = useState<InvitationResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createRoleId, setCreateRoleId] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createdUser, setCreatedUser] = useState<CreateUserResponse | null>(null);
  const [temporaryPasswordCopied, setTemporaryPasswordCopied] = useState(false);

  const [resetTarget, setResetTarget] = useState<TenantUser | null>(null);
  const [ownerPassword, setOwnerPassword] = useState("");
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetResult, setResetResult] = useState<TemporaryPasswordResetResponse | null>(null);
  const [resetPasswordCopied, setResetPasswordCopied] = useState(false);

    const fetchRoles = useCallback(async () => {
    return apiRequest<Role[]>("roles/");
  }, []);

  const loadRoles = useCallback(async () => {
    setIsLoadingRoles(true);

    try {
      const response = await fetchRoles();
      setRoles(response);

      setInviteRoleId((current) => {
        if (current && response.some((role) => role.id === current)) {
          return current;
        }

        return (
          response.find((role) => role.name !== "Owner")?.id ??
          response[0]?.id ??
          ""
        );
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("loadRolesError"));
    } finally {
      setIsLoadingRoles(false);
    }
  }, [fetchRoles, t]);

    const fetchUsers = useCallback(async () => {
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(PAGE_SIZE),
    });

    if (search) params.set("search", search);

    return apiRequest<UserListResponse>(
      `users/?${params.toString()}`,
    );
  }, [offset, search]);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await fetchUsers();
      setUsers(response.items);
      setTotal(response.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("loadError"));
    } finally {
      setIsLoading(false);
    }
  }, [fetchUsers, t]);

    useEffect(() => {
    let cancelled = false;

    async function loadInitialRoles() {
      try {
        const response = await fetchRoles();

        if (!cancelled) {
          setRoles(response);
          setInviteRoleId(
            response.find((role) => role.name !== "Owner")?.id ??
            response[0]?.id ??
            "",
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : t("loadRolesError"),
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingRoles(false);
        }
      }
    }

    void loadInitialRoles();

    return () => {
      cancelled = true;
    };
  }, [fetchRoles, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialUsers() {
      try {
        const response = await fetchUsers();

        if (!cancelled) {
          setUsers(response.items);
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

    void loadInitialUsers();

    return () => {
      cancelled = true;
    };
  }, [fetchUsers, t]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setOffset(0);
      setSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  function openInviteModal() {
    setInviteEmail("");
    setInvitation(null);
    setCopied(false);
    setError("");
    setSuccess("");
    setIsInviteOpen(true);
  }

  function closeInviteModal() {
    setIsInviteOpen(false);
    setInvitation(null);
    setInviteEmail("");
    setCopied(false);
  }

  function openCreateModal() {
    setCreateName("");
    setCreateEmail("");
    setCreatedUser(null);
    setTemporaryPasswordCopied(false);
    setError("");
    setSuccess("");
  
    setCreateRoleId(
      roles.find((role) => role.name !== "Owner")?.id ?? roles[0]?.id ?? "",
    );
  
    setIsCreateOpen(true);
  }
  
  function closeCreateModal() {
    setIsCreateOpen(false);
    setCreatedUser(null);
    setCreateName("");
    setCreateEmail("");
    setTemporaryPasswordCopied(false);
  }
  
  async function handleCreateUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
  
    if (!createName.trim() || !createEmail.trim() || !createRoleId) return;
  
    setIsCreating(true);
    setError("");
    setSuccess("");
  
    try {
      const response = await apiRequest<CreateUserResponse>("users/", {
        method: "POST",
        body: JSON.stringify({
          full_name: createName.trim(),
          email: createEmail.trim(),
          role_id: createRoleId,
        }),
      });
  
      setCreatedUser(response);
      setSuccess(t("createdUser"));
  
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("createError"));
    } finally {
      setIsCreating(false);
    }
  }
  
  async function handleCopyTemporaryPassword() {
    if (!createdUser?.temporary_password) return;
  
    try {
      await navigator.clipboard.writeText(createdUser.temporary_password);
      setTemporaryPasswordCopied(true);
    } catch {
      setError(t("copyError"));
    }
  }

  async function handleInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!inviteEmail.trim() || !inviteRoleId) return;

    setIsInviting(true);
    setError("");

    try {
      const response = await apiRequest<InvitationResponse>(
        "users/invitations",
        {
          method: "POST",
          body: JSON.stringify({
            email: inviteEmail.trim(),
            role_id: inviteRoleId,
          }),
        },
      );

      setInvitation(response);
      setSuccess(t("invitationCreated"));
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("inviteError"));
    } finally {
      setIsInviting(false);
    }
  }

  async function handleCopyToken() {
    if (!invitation?.invitation_token) return;

    try {
      await navigator.clipboard.writeText(invitation.invitation_token);
      setCopied(true);
    } catch {
      setError(t("copyError"));
    }
  }

  async function handleRoleChange(user: TenantUser, roleId: string) {
    if (roleId === user.role_id) return;

    setProcessingId(user.id);
    setError("");
    setSuccess("");

    try {
      const updated = await apiRequest<TenantUser>(
        `users/${user.id}/role`,
        {
          method: "PATCH",
          body: JSON.stringify({ role_id: roleId }),
        },
      );

      setUsers((current) =>
        current.map((item) => item.id === user.id ? updated : item),
      );

      setSuccess(t("roleUpdated"));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("roleUpdateError"));
    } finally {
      setProcessingId(null);
    }
  }

  async function handleRemove(user: TenantUser) {
    const confirmed = window.confirm(
      t("confirmRemove", { name: user.full_name }),
    );

    if (!confirmed) return;

    setProcessingId(user.id);
    setError("");
    setSuccess("");

    try {
      await apiRequest<void>(`users/${user.id}`, {
        method: "DELETE",
      });

      setSuccess(t("userRemoved"));

      if (users.length === 1 && offset > 0) {
        setOffset((current) => Math.max(0, current - PAGE_SIZE));
      } else {
        await loadUsers();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("removeError"));
    } finally {
      setProcessingId(null);
    }
  }

  function openResetPasswordModal(user: TenantUser) {
    setResetTarget(user);
    setOwnerPassword("");
    setResetResult(null);
    setResetPasswordCopied(false);
    setError("");
    setSuccess("");
  }
  
  function closeResetPasswordModal() {
    setResetTarget(null);
    setOwnerPassword("");
    setResetResult(null);
    setResetPasswordCopied(false);
  }
  
  async function handleResetTemporaryPassword(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
  
    if (!resetTarget || !ownerPassword.trim()) return;
  
    setIsResettingPassword(true);
    setError("");
  
    try {
      const response =
        await apiRequest<TemporaryPasswordResetResponse>(
          `users/${resetTarget.id}/reset-temporary-password`,
          {
            method: "POST",
            body: JSON.stringify({
              owner_password: ownerPassword,
            }),
          },
        );
  
      setResetResult(response);
      setOwnerPassword("");
      setResetPasswordCopied(false);
      setSuccess(t("temporaryPasswordReset"));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t("temporaryPasswordResetError"),
      );
    } finally {
      setIsResettingPassword(false);
    }
  }
  
  async function handleCopyResetPassword() {
    if (!resetResult?.temporary_password) return;
  
    try {
      await navigator.clipboard.writeText(
        resetResult.temporary_password,
      );
  
      setResetPasswordCopied(true);
    } catch {
      setError(t("copyError"));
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
            <h3 className="font-semibold">{t("members")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("total", { count: total })}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              disabled={isLoadingRoles || roles.length === 0}
              className="flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
              >
              <Users className="size-4" />
              {t("createUser")}
            </button>

            <button
              type="button"
              onClick={openInviteModal}
              disabled={isLoadingRoles || roles.length === 0}
              className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
            >
              <MailPlus className="size-4" />
              {t("invite")}
            </button>

            <button
              type="button"
              onClick={() => {
                void loadUsers();
                void loadRoles();
              }}
              disabled={isLoading}
              title={t("refresh")}
              aria-label={t("refresh")}
              className="flex size-10 items-center justify-center rounded-md border transition hover:bg-muted disabled:opacity-50"
            >
              <RefreshCw className={`size-4 ${isLoading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="relative mb-5">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {error && (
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
                <th className="px-3 py-3 font-medium">{t("email")}</th>
                <th className="px-3 py-3 font-medium">{t("role")}</th>
                <th className="px-3 py-3 font-medium">{t("joinedAt")}</th>
                <th className="px-3 py-3 font-medium">{t("status")}</th>
                <th className="px-3 py-3 text-right font-medium">{t("actions")}</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-muted-foreground">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="size-4 animate-spin" />
                      {t("loading")}
                    </span>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-12 text-center">
                    <Users className="mx-auto mb-3 size-8 text-muted-foreground/50" />
                    <p className="font-medium">{t("empty")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("emptyDescription")}
                    </p>
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isProcessing = processingId === user.id;

                  return (
                    <tr key={user.id} className="border-b last:border-0">
                      <td className="px-3 py-4">
                        <p className="font-medium">{user.full_name}</p>
                      </td>

                      <td className="px-3 py-4 text-muted-foreground">
                        {user.email}
                      </td>

                      <td className="px-3 py-4">
                        <div className="flex items-center gap-2">
                          <Shield className="size-4 text-muted-foreground" />
                          <select
                            value={user.role_id}
                            onChange={(event) =>
                              void handleRoleChange(user, event.target.value)
                            }
                            disabled={isProcessing || isLoadingRoles}
                            className="h-9 max-w-44 rounded-md border bg-background px-2 text-sm disabled:opacity-50"
                            aria-label={t("changeRoleFor", { name: user.full_name })}
                          >
                            {roles.map((role) => (
                              <option key={role.id} value={role.id}>
                                {role.name}
                              </option>
                            ))}
                          </select>
                          {isProcessing && (
                            <Loader2 className="size-4 animate-spin text-muted-foreground" />
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-4 text-muted-foreground">
                        {user.joined_at
                          ? new Intl.DateTimeFormat(undefined, {
                              dateStyle: "medium",
                            }).format(new Date(user.joined_at))
                          : "—"}
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            user.is_active
                              ? "bg-green-500/10 text-green-700"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {user.is_active ? t("active") : t("inactive")}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <div className="flex justify-end gap-2">
                        {user.must_change_password && (
                            <button
                                type="button"
                                onClick={() => openResetPasswordModal(user)}
                                disabled={isProcessing}
                                title={t("resetTemporaryPassword")}
                                aria-label={t("resetTemporaryPasswordFor", {
                                    name: user.full_name,
                                })}
                                className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:border-primary/30 hover:bg-primary/10 hover:text-primary disabled:opacity-50"
                                >
                                <KeyRound className="size-4" />
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => void handleRemove(user)}
                            disabled={isProcessing}
                            title={t("removeAccess")}
                            aria-label={t("removeAccessFor", {
                            name: user.full_name,
                            })}
                            className="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                        >
                            {isProcessing ? (
                            <Loader2 className="size-4 animate-spin" />
                            ) : (
                            <Trash2 className="size-4" />
                            )}
                        </button>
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

      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-xl bg-card p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                <h3 className="text-lg font-semibold">{t("createUserTitle")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                    {t("createUserDescription")}
                </p>
                </div>

                <button
                type="button"
                onClick={closeCreateModal}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
                aria-label={t("close")}
                >
                <X className="size-5" />
                </button>
            </div>

            {createdUser ? (
                <div className="space-y-4">
                <div className="rounded-lg border bg-muted/40 p-4">
                    <div className="mb-2 flex items-center gap-2 text-sm font-medium text-green-700">
                    <Check className="size-4" />
                    {createdUser.account_created
                        ? t("userCreated")
                        : t("existingUserLinked")}
                    </div>

                    <p className="text-sm">
                    <strong>{createdUser.full_name}</strong>
                    </p>
                    <p className="text-sm text-muted-foreground">
                    {createdUser.email}
                    </p>

                    {createdUser.temporary_password && (
                    <div className="mt-4">
                        <p className="text-sm font-medium">
                        {t("temporaryPassword")}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                        {t("temporaryPasswordDescription")}
                        </p>

                        <div className="mt-2 break-all rounded-md border bg-background p-3 font-mono text-sm">
                        {createdUser.temporary_password}
                        </div>

                        <button
                        type="button"
                        onClick={() => void handleCopyTemporaryPassword()}
                        className="mt-3 flex h-9 items-center gap-2 rounded-md border px-3 text-sm hover:bg-muted"
                        >
                        {temporaryPasswordCopied ? (
                            <Check className="size-4" />
                        ) : (
                            <Copy className="size-4" />
                        )}
                        {temporaryPasswordCopied
                            ? t("copied")
                            : t("copyPassword")}
                        </button>
                    </div>
                    )}

                    {!createdUser.account_created && (
                    <p className="mt-3 text-xs text-muted-foreground">
                        {t("existingUserDescription")}
                    </p>
                    )}
                </div>

                <div className="flex justify-end">
                    <button
                    type="button"
                    onClick={closeCreateModal}
                    className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
                    >
                    {t("close")}
                    </button>
                </div>
                </div>
            ) : (
                <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                    <label
                    htmlFor="create-user-name"
                    className="mb-1.5 block text-sm font-medium"
                    >
                    {t("name")}
                    </label>
                    <input
                    id="create-user-name"
                    type="text"
                    required
                    maxLength={150}
                    value={createName}
                    onChange={(event) => setCreateName(event.target.value)}
                    placeholder={t("namePlaceholder")}
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>

                <div>
                    <label
                    htmlFor="create-user-email"
                    className="mb-1.5 block text-sm font-medium"
                    >
                    {t("email")}
                    </label>
                    <input
                    id="create-user-email"
                    type="email"
                    required
                    value={createEmail}
                    onChange={(event) => setCreateEmail(event.target.value)}
                    placeholder={t("emailPlaceholder")}
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>

                <div>
                    <label
                    htmlFor="create-user-role"
                    className="mb-1.5 block text-sm font-medium"
                    >
                    {t("role")}
                    </label>
                    <select
                    id="create-user-role"
                    required
                    value={createRoleId}
                    onChange={(event) => setCreateRoleId(event.target.value)}
                    disabled={isLoadingRoles || roles.length === 0}
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                    >
                    <option value="" disabled>
                        {t("selectRole")}
                    </option>
                    {roles.map((role) => (
                        <option key={role.id} value={role.id}>
                        {role.name}
                        </option>
                    ))}
                    </select>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <button
                    type="button"
                    onClick={closeCreateModal}
                    className="h-10 rounded-md border px-4 text-sm hover:bg-muted"
                    >
                    {t("cancel")}
                    </button>

                    <button
                    type="submit"
                    disabled={isCreating || !createRoleId}
                    className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                    >
                    {isCreating && <Loader2 className="size-4 animate-spin" />}
                    {t("createUser")}
                    </button>
                </div>
                </form>
            )}
            </div>
        </div>
        )}

      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-xl bg-card p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                <h3 className="text-lg font-semibold">
                    {t("resetTemporaryPasswordTitle")}
                </h3>

                <p className="mt-1 text-sm text-muted-foreground">
                    {resetTarget.full_name} · {resetTarget.email}
                </p>
                </div>

                <button
                type="button"
                onClick={closeResetPasswordModal}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
                aria-label={t("close")}
                >
                <X className="size-5" />
                </button>
            </div>

            {resetResult ? (
                <div className="space-y-4">
                <div className="rounded-lg border bg-muted/40 p-4">
                    <div className="mb-2 flex items-center gap-2 text-sm font-medium text-green-700">
                    <Check className="size-4" />
                    {t("temporaryPasswordReset")}
                    </div>

                    <p className="text-sm text-muted-foreground">
                    {t("temporaryPasswordDescription")}
                    </p>

                    <div className="mt-3 break-all rounded-md border bg-background p-3 font-mono text-sm">
                    {resetResult.temporary_password}
                    </div>

                    <button
                    type="button"
                    onClick={() => void handleCopyResetPassword()}
                    className="mt-3 flex h-9 items-center gap-2 rounded-md border px-3 text-sm hover:bg-muted"
                    >
                    {resetPasswordCopied ? (
                        <Check className="size-4" />
                    ) : (
                        <Copy className="size-4" />
                    )}

                    {resetPasswordCopied
                        ? t("copied")
                        : t("copyPassword")}
                    </button>
                </div>

                <p className="text-xs text-muted-foreground">
                    {t("temporaryPasswordOneTimeNotice")}
                </p>

                <div className="flex justify-end">
                    <button
                    type="button"
                    onClick={closeResetPasswordModal}
                    className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
                    >
                    {t("close")}
                    </button>
                </div>
                </div>
            ) : (
                <form
                onSubmit={handleResetTemporaryPassword}
                className="space-y-4"
                >
                <p className="text-sm text-muted-foreground">
                    {t("resetTemporaryPasswordDescription")}
                </p>

                <div>
                    <label
                    htmlFor="owner-confirmation-password"
                    className="mb-1.5 block text-sm font-medium"
                    >
                    {t("ownerPassword")}
                    </label>

                    <input
                    id="owner-confirmation-password"
                    type="password"
                    required
                    maxLength={128}
                    autoComplete="current-password"
                    value={ownerPassword}
                    onChange={(event) =>
                        setOwnerPassword(event.target.value)
                    }
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <button
                    type="button"
                    onClick={closeResetPasswordModal}
                    className="h-10 rounded-md border px-4 text-sm hover:bg-muted"
                    >
                    {t("cancel")}
                    </button>

                    <button
                    type="submit"
                    disabled={isResettingPassword || !ownerPassword}
                    className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                    >
                    {isResettingPassword && (
                        <Loader2 className="size-4 animate-spin" />
                    )}

                    {t("confirmResetPassword")}
                    </button>
                </div>
                </form>
            )}
            </div>
        </div>
        )}

      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-card p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">{t("inviteTitle")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("inviteDescription")}
                </p>
              </div>

              <button
                type="button"
                onClick={closeInviteModal}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
                aria-label={t("close")}
              >
                <X className="size-5" />
              </button>
            </div>

            {invitation ? (
              <div className="space-y-4">
                <div className="rounded-lg border bg-muted/40 p-4">
                  <div className="mb-2 flex items-center gap-2 text-sm font-medium text-green-700">
                    <Check className="size-4" />
                    {t("invitationCreated")}
                  </div>

                  <p className="text-sm text-muted-foreground">
                    {t("tokenInstructions")}
                  </p>

                  <div className="mt-3 break-all rounded-md border bg-background p-3 font-mono text-xs">
                    {invitation.invitation_token}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyToken()}
                    className="mt-3 flex h-9 items-center gap-2 rounded-md border px-3 text-sm hover:bg-muted"
                  >
                    {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                    {copied ? t("copied") : t("copyToken")}
                  </button>

                  <p className="mt-3 text-xs text-muted-foreground">
                    {t("expiresAt", {
                      date: new Intl.DateTimeFormat(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(invitation.expires_at)),
                    })}
                  </p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={closeInviteModal}
                    className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
                  >
                    {t("close")}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleInvite} className="space-y-4">
                <div>
                  <label htmlFor="invite-email" className="mb-1.5 block text-sm font-medium">
                    {t("email")}
                  </label>
                  <input
                    id="invite-email"
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(event) => setInviteEmail(event.target.value)}
                    placeholder={t("emailPlaceholder")}
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label htmlFor="invite-role" className="mb-1.5 block text-sm font-medium">
                    {t("role")}
                  </label>
                  <select
                    id="invite-role"
                    required
                    value={inviteRoleId}
                    onChange={(event) => setInviteRoleId(event.target.value)}
                    disabled={isLoadingRoles || roles.length === 0}
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                  >
                    <option value="" disabled>{t("selectRole")}</option>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeInviteModal}
                    className="h-10 rounded-md border px-4 text-sm hover:bg-muted"
                  >
                    {t("cancel")}
                  </button>

                  <button
                    type="submit"
                    disabled={isInviting || !inviteRoleId}
                    className="flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                  >
                    {isInviting && <Loader2 className="size-4 animate-spin" />}
                    {t("sendInvite")}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
