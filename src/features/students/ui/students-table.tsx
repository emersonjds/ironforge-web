"use client";

import {
  useRef,
  useState,
  useCallback,
  useEffect,
  type KeyboardEvent,
} from "react";
import type { AthleteListItem } from "@/entities/athlete";
import { useResendInvite } from "../api/use-resend-invite";
import { useSuspendAthlete } from "../api/use-suspend-athlete";
import { useReactivateAthlete } from "../api/use-reactivate-athlete";

const GOAL_LABEL: Record<AthleteListItem["goal"], string> = {
  hypertrophy: "Hipertrofia",
  strength: "Força",
  cutting: "Cutting",
  recomp: "Recomp",
};
const LEVEL_LABEL: Record<AthleteListItem["experienceLevel"], string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function PlanBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-theme-xs font-medium text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
      <span aria-hidden className="size-1.5 rounded-full bg-brand-500 dark:bg-brand-400" />
      Plano ativo
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
      Sem plano
    </span>
  );
}

// ── ActionsMenu ─────────────────────────────────────────────────────────────

interface ActionsMenuProps {
  athlete: AthleteListItem;
  onOpenDrawer: () => void;
  onTerminate: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

function ActionsMenu({ athlete, onOpenDrawer, onTerminate, triggerRef }: ActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [didResend, setDidResend] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isPending = athlete.relationStatus === "pending";
  const isSuspended = athlete.relationStatus === "suspended";
  const isActive = athlete.relationStatus === "active";

  const { mutate: resendInvite, isPending: isResending } = useResendInvite();
  const { mutate: suspend, isPending: isSuspending } = useSuspendAthlete();
  const { mutate: reactivate, isPending: isReactivating } = useReactivateAthlete();

  const close = useCallback(() => setIsOpen(false), []);
  const toggle = () => setIsOpen((v) => !v);

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return;
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        close();
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isOpen, close]);

  // Keyboard: Esc closes; Arrow keys move focus within menu items
  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      close();
      triggerRef.current?.focus();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const items = menuRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"])',
      );
      if (!items || items.length === 0) return;
      const focused = document.activeElement as HTMLElement;
      const idx = Array.from(items).indexOf(focused);
      const next =
        e.key === "ArrowDown"
          ? (idx + 1) % items.length
          : (idx - 1 + items.length) % items.length;
      items[next].focus();
    }
  }

  function handleVerPerfil() {
    close();
    onOpenDrawer();
  }

  function handleAtribuirPlano() {
    if (isPending) return;
    close();
    onOpenDrawer();
  }

  function handleReenviarConvite() {
    if (!isPending) return;
    resendInvite(athlete.athleteId, {
      onSuccess: () => setDidResend(true),
    });
    close();
  }

  function handleSuspender() {
    suspend(athlete.athleteId);
    close();
  }

  function handleReativar() {
    reactivate(athlete.athleteId);
    close();
  }

  function handleEncerrar() {
    close();
    onTerminate();
  }

  const planLabel = athlete.hasActivePlan ? "Trocar plano" : "Atribuir plano";
  const planDisabled = isPending;

  return (
    <div ref={menuRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Ações para ${athlete.displayName}`}
        className="flex size-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-300"
      >
        {/* Kebab ⋯ (vertical dots) */}
        <svg aria-hidden="true" className="size-4" fill="currentColor" viewBox="0 0 20 20">
          <circle cx="10" cy="4" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="10" cy="16" r="1.5" />
        </svg>
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label={`Ações para ${athlete.displayName}`}
          className="absolute right-0 z-10 mt-1 w-56 rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-800 dark:bg-gray-900"
        >
          {/* Ver perfil */}
          <button
            type="button"
            role="menuitem"
            onClick={handleVerPerfil}
            className="flex w-full items-center px-4 py-2 text-left text-theme-sm text-gray-700 transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Ver perfil
          </button>

          {/* Atribuir / Trocar plano */}
          <div className="group relative">
            <button
              type="button"
              role="menuitem"
              onClick={handleAtribuirPlano}
              disabled={planDisabled}
              aria-disabled={planDisabled}
              aria-describedby={planDisabled ? `pending-tip-${athlete.athleteId}` : undefined}
              className="flex w-full items-center px-4 py-2 text-left text-theme-sm text-gray-700 transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              {planLabel}
            </button>
            {planDisabled && (
              <span
                id={`pending-tip-${athlete.athleteId}`}
                role="tooltip"
                className="pointer-events-none absolute -top-8 left-4 z-20 hidden whitespace-nowrap rounded-lg bg-gray-800 px-2.5 py-1 text-theme-xs text-white group-focus-within:block group-hover:block dark:bg-gray-700"
              >
                Aguardando o aluno aceitar o convite.
              </span>
            )}
          </div>

          {/* Reenviar convite — pending only */}
          {isPending && (
            <button
              type="button"
              role="menuitem"
              onClick={handleReenviarConvite}
              disabled={isResending}
              className="flex w-full items-center px-4 py-2 text-left text-theme-sm text-gray-700 transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none disabled:opacity-50 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              {isResending ? "Reenviando…" : "Reenviar convite"}
            </button>
          )}

          {/* Suspender acesso — active only */}
          {isActive && (
            <>
              <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
              <button
                type="button"
                role="menuitem"
                onClick={handleSuspender}
                disabled={isSuspending}
                className="flex w-full items-center px-4 py-2 text-left text-theme-sm text-warning-700 transition-colors hover:bg-warning-50 focus-visible:bg-warning-50 focus-visible:outline-none disabled:opacity-50 dark:text-warning-400 dark:hover:bg-warning-500/10"
              >
                {isSuspending ? "Suspendendo…" : "Suspender acesso"}
              </button>
            </>
          )}

          {/* Reativar acesso — suspended only */}
          {isSuspended && (
            <>
              <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
              <button
                type="button"
                role="menuitem"
                onClick={handleReativar}
                disabled={isReactivating}
                className="flex w-full items-center px-4 py-2 text-left text-theme-sm text-brand-600 transition-colors hover:bg-brand-50 focus-visible:bg-brand-50 focus-visible:outline-none disabled:opacity-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
              >
                {isReactivating ? "Reativando…" : "Reativar acesso"}
              </button>
            </>
          )}

          {/* Encerrar acompanhamento — active ou suspended (não pending) */}
          {!isPending && (
            <>
              <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
              <button
                type="button"
                role="menuitem"
                onClick={handleEncerrar}
                className="flex w-full items-center px-4 py-2 text-left text-theme-sm text-error-600 transition-colors hover:bg-error-50 focus-visible:bg-error-50 focus-visible:outline-none dark:text-error-400 dark:hover:bg-error-500/10"
              >
                Encerrar acompanhamento
              </button>
            </>
          )}
        </div>
      )}

      {/* Inline sr-only success feedback for resend (no drawer needed) */}
      {didResend && (
        <p role="status" aria-live="polite" className="sr-only">
          Convite reenviado para {athlete.displayName}.
        </p>
      )}
    </div>
  );
}

// ── StudentsTable ────────────────────────────────────────────────────────────

const COLS = ["Aluno", "Objetivo", "Nível", "Plano", "Última sessão", "Ações"];

export interface StudentsTableProps {
  items: AthleteListItem[];
  isLoading?: boolean;
  onOpenDrawer: (athlete: AthleteListItem, triggerEl: HTMLElement) => void;
  onTerminate: (athlete: AthleteListItem) => void;
}

export function StudentsTable({
  items,
  isLoading,
  onOpenDrawer,
  onTerminate,
}: StudentsTableProps) {
  // Per-row trigger refs map (keyed by athleteId)
  const triggerRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());

  function getTriggerRef(athleteId: string): React.RefObject<HTMLButtonElement | null> {
    return {
      get current() {
        return triggerRefs.current.get(athleteId) ?? null;
      },
      set current(el: HTMLButtonElement | null) {
        triggerRefs.current.set(athleteId, el);
      },
    };
  }

  function handleOpenDrawer(athlete: AthleteListItem) {
    const triggerEl = triggerRefs.current.get(athlete.athleteId);
    onOpenDrawer(athlete, (triggerEl ?? document.body) as HTMLElement);
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
      <table className="min-w-full text-left" aria-busy={isLoading ? true : undefined}>
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-800">
            {COLS.map((c) => (
              <th
                key={c}
                scope="col"
                className="px-5 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400"
              >
                {c === "Ações" ? <span className="sr-only">Ações</span> : c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={`sk-${i}`}>
                  {COLS.map((c) => (
                    <td key={c} className="px-5 py-4">
                      <div className="h-4 w-24 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
                    </td>
                  ))}
                </tr>
              ))
            : items.map((a) => {
                const triggerRef = getTriggerRef(a.athleteId);
                const isSuspended = a.relationStatus === "suspended";
                return (
                  <tr
                    key={a.athleteId}
                    className="hover:bg-gray-50 dark:hover:bg-white/[0.02]"
                  >
                    {/* Nome + badge de suspenso */}
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenDrawer(a)}
                          className="text-theme-sm font-medium text-brand-500 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-brand-300"
                        >
                          {a.displayName}
                        </button>
                        {isSuspended && (
                          <span
                            title="Acesso ao app bloqueado"
                            className="inline-flex items-center rounded-full bg-warning-50 px-2 py-0.5 text-theme-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-400"
                          >
                            Suspenso
                          </span>
                        )}
                        {a.relationStatus === "pending" && (
                          <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-theme-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                            Pendente
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                      {GOAL_LABEL[a.goal]}
                    </td>
                    <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                      {LEVEL_LABEL[a.experienceLevel]}
                    </td>
                    <td className="px-5 py-4">
                      <PlanBadge active={a.hasActivePlan} />
                    </td>
                    <td className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">
                      {formatDate(a.lastSessionAt)}
                    </td>
                    <td className="px-5 py-4">
                      <ActionsMenu
                        athlete={a}
                        onOpenDrawer={() => handleOpenDrawer(a)}
                        onTerminate={() => onTerminate(a)}
                        triggerRef={triggerRef}
                      />
                    </td>
                  </tr>
                );
              })}
        </tbody>
      </table>
    </div>
  );
}
