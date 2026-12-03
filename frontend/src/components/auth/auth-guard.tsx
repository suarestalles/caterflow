
"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "@/i18n/navigation";
import { useAuth } from "@/providers/auth-provider";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { session, isLoading, error } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isPlatformAdmin = session?.is_platform_admin === true;
  const hasTenantAccess = Boolean(session?.tenant) && !isPlatformAdmin;
  const mustChangePassword =
    session?.user.must_change_password === true;

  const isChangePasswordPage = pathname === "/change-password";

  useEffect(() => {
    if (isLoading || error) return;

    if (!session) {
      router.replace("/login");
      return;
    }

    if (isPlatformAdmin) {
      router.replace("/platform");
      return;
    }

    if (!hasTenantAccess) {
      router.replace("/login");
      return;
    }

    if (mustChangePassword && !isChangePasswordPage) {
      router.replace("/change-password");
      return;
    }

    if (!mustChangePassword && isChangePasswordPage) {
      router.replace("/");
    }
  }, [
    session,
    isLoading,
    error,
    isPlatformAdmin,
    hasTenantAccess,
    mustChangePassword,
    isChangePasswordPage,
    router,
  ]);

  if (isLoading || error || !session || !hasTenantAccess) {
    return null;
  }

  if (mustChangePassword && !isChangePasswordPage) {
    return null;
  }

  if (!mustChangePassword && isChangePasswordPage) {
    return null;
  }

  return children;
}
