"use client";

import {
  useEffect,
  useRef,
  useState,
  useCallback,
  type KeyboardEvent,
} from "react";
import { useQuery } from "@tanstack/react-query";
import type { AthleteListItem } from "@/entities/athlete";
import { getPlanTemplates } from "@/shared/lib/api/plans";
import { useAssignPlan } from "../api/use-assign-plan";
import { useSuspendAthlete } from "../api/use-suspend-athlete";
import { useReactivateAthlete } from "../api/use-reactivate-athlete";

// ── helpers ────────────────────────────────────────────────────────────────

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

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// ── component ──────────────────────────────────────────────────────────────

interface StudentDrawerProps {
  athlete: AthleteListItem | null;
  triggerRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
}

export function StudentDrawer({ athlete, triggerRef, onClose }: StudentDrawerProps) {
  const isOpen = athlete !== null;

  // Refs para focus management
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Form state
  const [templateId, setTemplateId] = useState("");
  const [startDate, setStartDate] = useState(today());
  const [ackArchive, setAckArchive] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const { mutate: assignPlanMutate, isPending: isAssigning } = useAssignPlan(
    athlete?.athleteId ?? "",
  );

  // Plan templates query (only when drawer is open)
  const { data: templatesData, isLoading: isLoadingTemplates } = useQuery({
    queryKey: ["coach", "plan-templates"],
    queryFn: getPlanTemplates,
    enabled: isOpen,
  });
  const templates = templatesData?.items ?? [];

  // Reset form when athlete changes
  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTemplateId("");
      setStartDate(today());
      setAckArchive(false);
      setFeedbackMsg(null);
    }
  }, [athlete?.athleteId, isOpen]);

  // Focus close button when drawer opens
  useEffect(() => {
    if (isOpen) {
      const id = setTimeout(() => {
        closeButtonRef.current?.focus();
      }, 50);
      return () => clearTimeout(id);
    }
  }, [isOpen]);

  // Return focus to trigger when closed
  useEffect(() => {
    if (!isOpen && triggerRef.current) {
      triggerRef.current.focus();
    }
  }, [isOpen, triggerRef]);

  // Trap focus inside panel + Esc to close
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab") {
        const panel = panelRef.current;
        if (!panel) return;
        const focusable = panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [onClose],
  );

  const { mutate: suspend, isPending: isSuspending } = useSuspendAthlete();
  const { mutate: reactivate, isPending: isReactivating } = useReactivateAthlete();

  const isPending = athlete?.relationStatus === "pending";
  const isSuspended = athlete?.relationStatus === "suspended";
  const hasActivePlan = athlete?.hasActivePlan ?? false;
  const ctaLabel = hasActivePlan ? "Trocar plano" : "Atribuir plano";

  const canSubmit =
    !isPending &&
    templateId !== "" &&
    startDate !== "" &&
    (!hasActivePlan || ackArchive) &&
    !isAssigning;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || !athlete) return;

    setFeedbackMsg(null);
    assignPlanMutate(
      { templateId, startDate },
      {
        onSuccess: () => {
          setFeedbackMsg({
            type: "success",
            text: hasActivePlan ? "Plano trocado com sucesso." : "Plano atribuído com sucesso.",
          });
          setTemplateId("");
          setStartDate(today());
          setAckArchive(false);
        },
        onError: () => {
          setFeedbackMsg({ type: "error", text: "Erro ao atribuir plano. Tente novamente." });
        },
      },
    );
  }

  // Motion preference — checked once on render (safe: SSR returns false)
  const prefersReducedMotion =
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

  const transitionClass = prefersReducedMotion
    ? ""
    : "transition-transform duration-300 ease-in-out";

  return (
    <>
      {/* Overlay */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={[
          "fixed inset-0 z-40 bg-black/40",
          isOpen ? "block" : "hidden",
        ].join(" ")}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-drawer-title"
        onKeyDown={handleKeyDown}
        className={[
          "fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-white shadow-xl dark:bg-gray-900 sm:w-[440px]",
          transitionClass,
          isOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2
            id="student-drawer-title"
            className="text-title-sm font-semibold text-gray-800 dark:text-white/90"
          >
            Perfil do aluno
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar painel"
            className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            {/* X icon */}
            <svg aria-hidden="true" className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body — only rendered when athlete is set to avoid stale data flash */}
        {athlete && (
          <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
            {/* Avatar + identity */}
            <div className="flex items-center gap-4">
              <div
                aria-hidden="true"
                className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-500 dark:bg-brand-500/20 dark:text-brand-accent"
              >
                {initials(athlete.displayName)}
              </div>
              <div>
                <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                  {athlete.displayName}
                </p>
                {/* Status chips row */}
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center rounded-full bg-brand-100 px-2.5 py-0.5 text-theme-xs font-medium text-brand-500 dark:bg-brand-500/20 dark:text-brand-accent">
                    {GOAL_LABEL[athlete.goal]}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    {LEVEL_LABEL[athlete.experienceLevel]}
                  </span>
                  {athlete.hasActivePlan ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-theme-xs font-medium text-brand-500 dark:bg-brand-500/15 dark:text-brand-accent">
                      <span aria-hidden className="size-1.5 rounded-full bg-brand-500 dark:bg-brand-accent" />
                      Plano ativo
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                      Sem plano
                    </span>
                  )}
                  {athlete.relationStatus === "pending" && (
                    <span className="inline-flex items-center rounded-full bg-orange-50 px-2.5 py-0.5 text-theme-xs font-medium text-orange-600 dark:bg-orange-500/10 dark:text-orange-400">
                      Convite pendente
                    </span>
                  )}
                  {athlete.relationStatus === "suspended" && (
                    <span
                      title="Acesso ao app bloqueado"
                      className="inline-flex items-center rounded-full bg-warning-50 px-2.5 py-0.5 text-theme-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-400"
                    >
                      Suspenso
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Last session */}
            <div>
              <p className="text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                Última sessão
              </p>
              <p className="mt-0.5 text-theme-sm text-gray-800 dark:text-white/90">
                {athlete.lastSessionAt
                  ? new Date(athlete.lastSessionAt).toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })
                  : "Nenhuma sessão registrada"}
              </p>
            </div>

            {/* Divider */}
            <hr className="border-gray-200 dark:border-gray-800" />

            {/* Assign / Swap plan section */}
            <section aria-labelledby="assign-plan-heading">
              <h3
                id="assign-plan-heading"
                className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
              >
                {ctaLabel}
              </h3>

              {isPending ? (
                <p
                  className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400"
                  role="note"
                >
                  O plano só pode ser atribuído após o aluno aceitar o convite.
                </p>
              ) : (
                <form onSubmit={handleSubmit} className="mt-3 space-y-4" noValidate>
                  {/* Template select */}
                  <div>
                    <label
                      htmlFor="plan-template-select"
                      className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300"
                    >
                      Template de treino
                    </label>
                    <select
                      id="plan-template-select"
                      value={templateId}
                      onChange={(e) => setTemplateId(e.target.value)}
                      required
                      disabled={isLoadingTemplates || isAssigning}
                      className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
                    >
                      <option value="">
                        {isLoadingTemplates ? "Carregando…" : "Selecione um template"}
                      </option>
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Start date */}
                  <div>
                    <label
                      htmlFor="plan-start-date"
                      className="block text-theme-xs font-medium text-gray-700 dark:text-gray-300"
                    >
                      Data de início
                    </label>
                    <input
                      id="plan-start-date"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                      disabled={isAssigning}
                      className="mt-1 block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
                    />
                  </div>

                  {/* Archive acknowledgement (swap only) */}
                  {hasActivePlan && (
                    <div className="flex items-start gap-3 rounded-lg border border-orange-200 bg-orange-50 p-3 dark:border-orange-500/30 dark:bg-orange-500/10">
                      <input
                        id="ack-archive"
                        type="checkbox"
                        checked={ackArchive}
                        onChange={(e) => setAckArchive(e.target.checked)}
                        disabled={isAssigning}
                        className="mt-0.5 size-4 shrink-0 rounded border-gray-300 text-brand-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
                      />
                      <label
                        htmlFor="ack-archive"
                        className="text-theme-xs text-orange-700 dark:text-orange-400"
                      >
                        Entendo que o plano atual será arquivado ao confirmar a troca.
                      </label>
                    </div>
                  )}

                  {/* Feedback */}
                  {feedbackMsg && (
                    <p
                      role="status"
                      aria-live="polite"
                      className={[
                        "rounded-lg px-3 py-2 text-theme-xs font-medium",
                        feedbackMsg.type === "success"
                          ? "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400"
                          : "bg-error-50 text-error-600 dark:bg-error-500/10 dark:text-error-400",
                      ].join(" ")}
                    >
                      {feedbackMsg.text}
                    </p>
                  )}

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    aria-busy={isAssigning}
                    className="w-full rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white transition-colors hover:bg-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isAssigning ? "Salvando…" : ctaLabel}
                  </button>
                </form>
              )}
            </section>

            {/* Ações de acesso — suspend / reactivate */}
            {(athlete.relationStatus === "active" || isSuspended) && (
              <>
                <hr className="border-gray-200 dark:border-gray-800" />
                <section aria-labelledby="access-heading">
                  <h3
                    id="access-heading"
                    className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
                  >
                    Acesso ao app
                  </h3>

                  {isSuspended ? (
                    <div className="mt-3 space-y-3">
                      <div className="rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 dark:border-warning-500/30 dark:bg-warning-500/10">
                        <p className="text-theme-xs text-warning-700 dark:text-warning-400">
                          Acesso suspenso. O aluno não consegue acessar treinos ou
                          conteúdos enquanto estiver neste estado.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => reactivate(athlete.athleteId)}
                        disabled={isReactivating}
                        className="w-full rounded-lg border border-brand-500 px-4 py-2.5 text-theme-sm font-medium text-brand-500 transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-brand-accent dark:text-brand-accent dark:hover:bg-brand-500/10"
                      >
                        {isReactivating ? "Reativando…" : "Reativar acesso"}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                        Suspenda o acesso quando houver inadimplência. O aluno mantém
                        o histórico de treinos, mas não acessa novos conteúdos.
                      </p>
                      <button
                        type="button"
                        onClick={() => suspend(athlete.athleteId)}
                        disabled={isSuspending}
                        className="mt-3 w-full rounded-lg border border-warning-300 px-4 py-2.5 text-theme-sm font-medium text-warning-700 transition-colors hover:bg-warning-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-warning-500/50 dark:text-warning-400 dark:hover:bg-warning-500/10"
                      >
                        {isSuspending ? "Suspendendo…" : "Suspender acesso"}
                      </button>
                    </div>
                  )}
                </section>
              </>
            )}

            {/* TODO: deload/week-config — deferred */}
            {/* TODO: load-history charts — deferred */}
          </div>
        )}
      </div>
    </>
  );
}
