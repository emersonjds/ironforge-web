"use client";

import type React from "react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { clearSession, getSession, saveSession, type Session } from "@/shared/lib/auth/session";
import { ApiError, setRefreshHandler, setUnauthorizedHandler } from "@/shared/lib/api/client";
import { logout as revokeSession, refreshSession } from "@/entities/session";

type AuthContextType = {
  session: Session | null;
  isLoading: boolean;
  /** Releitura da sessão do storage — chamar depois de um login bem-sucedido. */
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
    const refreshToken = getSession()?.refreshToken;
    const revoke = refreshToken ? revokeSession(refreshToken).catch(() => {}) : Promise.resolve();
    void revoke.then(() => {
      clearSession();
      setSession(null);
      isSigningOut.current = false;
      router.push("/signin");
    });
  }, [router]);

  useEffect(() => {
    // Leitura síncrona do localStorage no mount — precisa rodar antes do
    // primeiro render que decide se a rota é protegida.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    setIsLoading(false);
    setUnauthorizedHandler(logout);
    setRefreshHandler(async (refreshToken) => {
      const renewed = await refreshSession(refreshToken).catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) clearSession();
        throw error;
      });
      saveSession(renewed);
      refresh();
      return renewed;
    });

    return () => {
      setUnauthorizedHandler(null);
      setRefreshHandler(null);
    };
  }, [refresh, logout]);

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
