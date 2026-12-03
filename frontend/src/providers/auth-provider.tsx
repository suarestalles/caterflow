
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type TenantInfo = {
  id: string;
  name: string;
};

export type AuthSession = {
  user: {
    id: string;
    full_name: string;
    email: string;
    must_change_password?: boolean;
  };
  tenant?: TenantInfo;
  available_tenants?: TenantInfo[];
  is_platform_admin?: boolean;
};

type AuthContextValue = {
  session: AuthSession | null;
  isLoading: boolean;
  error: string | null;
  reloadSession: () => Promise<boolean>;
  switchTenant: (tenantId: string) => Promise<boolean>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

let sessionRequest: Promise<AuthSession | null> | null = null;

async function requestSession(): Promise<AuthSession | null> {
  if (!sessionRequest) {
    sessionRequest = fetch("/api/auth/session", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as AuthSession;
      })
      .finally(() => {
        sessionRequest = null;
      });
  }

  return sessionRequest;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reloadSession = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const currentSession = await requestSession();
      setSession(currentSession);
      return currentSession !== null;
    } catch {
      setSession(null);
      setError(
        "Não foi possível verificar sua sessão. Verifique sua conexão.",
      );
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const switchTenant = useCallback(
    async (tenantId: string) => {
      const response = await fetch("/api/auth/switch-tenant", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenant_id: tenantId,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof result?.message === "string"
            ? result.message
            : "Não foi possível trocar de empresa.",
        );
      }

      const authenticated = await reloadSession();

      if (!authenticated) {
        throw new Error(
          "A troca foi realizada, mas não foi possível atualizar a sessão.",
        );
      }

      return true;
    },
    [reloadSession],
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      setSession(null);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialSession() {
      try {
        const currentSession = await requestSession();

        if (!cancelled) {
          setSession(currentSession);
        }
      } catch {
        if (!cancelled) {
          setSession(null);
          setError(
            "Não foi possível verificar sua sessão. Verifique sua conexão.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialSession();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        isLoading,
        error,
        reloadSession,
        switchTenant,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  }

  return context;
}
