"use client";

import type React from "react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { clearLegacySession, clearSession, getSession, saveSession, type Session } from "@/shared/lib/auth/session";
import { ApiError, setRefreshHandler, setUnauthorizedHandler } from "@/shared/lib/api/client";
import { endSession, restoreSession } from "@/entities/session";

type AuthContextType = {
  session: Session | null;
  isLoading: boolean;
  /** Releitura da sessão em memória — chamar depois de um login bem-sucedido. */
  refresh: () => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const isSigningOut = useRef(false);

  const refresh = useCallback(() => {
    setSession(getSession());
  }, []);

  const logout = useCallback(() => {
    if (isSigningOut.current) return;
    isSigningOut.current = true;
    const revoke = getSession() ? endSession().catch(() => {}) : Promise.resolve();
    void revoke.then(() => {
      clearSession();
      setSession(null);
      isSigningOut.current = false;
      router.push("/signin");
    });
  }, [router]);

  const renew = useCallback(async () => {
    const renewed = await restoreSession().catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 401) clearSession();
      throw error;
    });
    saveSession(renewed);
    refresh();
    return renewed;
  }, [refresh]);

  useEffect(() => {
    clearLegacySession();
    setUnauthorizedHandler(logout);
    setRefreshHandler(renew);
    if (getSession()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      refresh();
      setIsLoading(false);
    } else {
      void renew()
        .catch(() => {})
        .finally(() => setIsLoading(false));
    }

    return () => {
      setUnauthorizedHandler(null);
      setRefreshHandler(null);
    };
  }, [refresh, logout, renew]);

  return (
    <AuthContext.Provider value={{ session, isLoading, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
