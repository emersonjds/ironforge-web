"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { endSession, restoreSession } from "@/entities/session";
import {
  ApiError,
  refreshOnce,
  setRefreshHandler,
  setUnauthorizedHandler,
} from "@/shared/lib/api/client";
import {
  clearLegacySession,
  clearSession,
  getSession,
  type Session,
  saveSession,
} from "@/shared/lib/auth/session";

type AuthContextType = {
  session: Session | null;
  isLoading: boolean;
  /** True when restoring the session failed for a reason other than being signed out. */
  restoreFailed: boolean;
  retryRestore: () => void;
  /** Releitura da sessão em memória — chamar depois de um login bem-sucedido. */
  refresh: () => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SESSION_CHANNEL = "ironforge-session";
const SIGNED_OUT = "signed-out";

const openSessionChannel = () =>
  typeof BroadcastChannel === "undefined"
    ? null
    : new BroadcastChannel(SESSION_CHANNEL);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const sessionUserId = useRef<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [restoreFailed, setRestoreFailed] = useState(false);
  const isSigningOut = useRef(false);
  const channel = useRef<BroadcastChannel | null>(null);

  const refresh = useCallback(() => {
    const current = getSession();
    const userId = current?.user.id ?? null;
    const isAnotherUser =
      sessionUserId.current !== null && sessionUserId.current !== userId;
    sessionUserId.current = userId;
    if (isAnotherUser) void queryClient.resetQueries();
    setSession(current);
  }, [queryClient]);

  const signOutLocally = useCallback(() => {
    clearSession();
    sessionUserId.current = null;
    queryClient.clear();
    setSession(null);
    router.push("/signin");
  }, [router, queryClient]);

  const logout = useCallback(() => {
    if (isSigningOut.current) return;
    isSigningOut.current = true;
    const revoke = getSession()
      ? endSession().catch(() => {})
      : Promise.resolve();
    void revoke.then(() => {
      channel.current?.postMessage(SIGNED_OUT);
      isSigningOut.current = false;
      signOutLocally();
    });
  }, [signOutLocally]);

  const renew = useCallback(async () => {
    const renewed = await restoreSession().catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 401) clearSession();
      throw error;
    });
    saveSession(renewed);
    refresh();
    return renewed;
  }, [refresh]);

  const restore = useCallback(() => {
    setRestoreFailed(false);
    setIsLoading(true);
    void refreshOnce()
      .catch((error: unknown) => {
        if (!(error instanceof ApiError && error.status === 401))
          setRestoreFailed(true);
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    clearLegacySession();
    setUnauthorizedHandler(logout);
    setRefreshHandler(renew);
    if (getSession()) {
      refresh();
      setIsLoading(false);
    } else {
      restore();
    }

    return () => {
      setUnauthorizedHandler(null);
      setRefreshHandler(null);
    };
  }, [refresh, logout, renew, restore]);

  useEffect(() => {
    const sessionChannel = openSessionChannel();
    channel.current = sessionChannel;
    if (sessionChannel) {
      sessionChannel.onmessage = (event: MessageEvent) => {
        if (event.data === SIGNED_OUT) signOutLocally();
      };
    }
    return () => {
      sessionChannel?.close();
      channel.current = null;
    };
  }, [signOutLocally]);

  return (
    <AuthContext.Provider
      value={{
        session,
        isLoading,
        restoreFailed,
        retryRestore: restore,
        refresh,
        logout,
      }}
    >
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
