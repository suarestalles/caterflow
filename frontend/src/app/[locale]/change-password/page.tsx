
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { Check, Eye, EyeOff, Loader2 } from "lucide-react";

import { useAuth } from "@/providers/auth-provider";
import { apiRequest, ApiError } from "@/lib/api/client";

export default function ChangePasswordPage() {
  const t = useTranslations("ChangePassword");
  const router = useRouter();
  const { reloadSession } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (newPassword.length < 12) {
      setError(t("passwordTooShort"));
      return;
    }

    if (newPassword.length > 128) {
      setError(t("passwordTooLong"));
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(t("passwordMismatch"));
      return;
    }

    if (currentPassword === newPassword) {
      setError(t("samePassword"));
      return;
    }

    setIsSubmitting(true);

    try {
      await apiRequest<void>("auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });

      const authenticated = await reloadSession();

      if (!authenticated) {
        setError(t("sessionError"));
        return;
      }

      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t("changeError"),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <section className="w-full max-w-md rounded-xl border bg-card p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Check className="size-6" />
          </div>

          <p className="text-sm font-semibold uppercase tracking-wider text-primary">
            CaterFlow
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight">
            {t("title")}
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {t("description")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="current-password"
              className="mb-1.5 block text-sm font-medium"
            >
              {t("currentPassword")}
            </label>

            <input
              id="current-password"
              type={showPasswords ? "text" : "password"}
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="h-11 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label
              htmlFor="new-password"
              className="mb-1.5 block text-sm font-medium"
            >
              {t("newPassword")}
            </label>

            <input
              id="new-password"
              type={showPasswords ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="h-11 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="mb-1.5 block text-sm font-medium"
            >
              {t("confirmPassword")}
            </label>

            <input
              id="confirm-password"
              type={showPasswords ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="h-11 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((value) => !value)}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            {showPasswords ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
            {showPasswords ? t("hidePasswords") : t("showPasswords")}
          </button>

          {error && (
            <div
              role="alert"
              className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
          >
            {isSubmitting && (
              <Loader2 className="size-4 animate-spin" />
            )}
            {t("submit")}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          {t("passwordHint")}
        </p>
      </section>
    </main>
  );
}
