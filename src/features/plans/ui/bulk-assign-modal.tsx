"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useAthletes } from "@/entities/athlete";
import type { Athlete } from "@/entities/athlete";
import { GOAL_LABEL } from "@/entities/plan";
import DatePicker from "@/components/form/date-picker";
import { lockBodyScroll } from "@/shared/lib/scroll-lock";
import { ApiError } from "@/shared/lib/api/client";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useBulkAssign } from "../api/use-bulk-assign";

// ─── helpers ────────────────────────────────────────────────────────────────

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

type Step = 1 | 2 | 3;

// ─── sub-components ─────────────────────────────────────────────────────────

interface AthleteRowProps {
  athlete: Athlete;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function AthleteRow({ athlete, checked, onChange }: AthleteRowProps) {
  const id = `ath-chk-${athlete.id}`;
  return (
    <li className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-white/[0.03]">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-900"
        aria-label={`Selecionar ${athlete.displayName}`}
      />
      {/* initials avatar */}
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-theme-xs font-semibold text-brand-600 dark:bg-brand-500/20 dark:text-brand-accent"
      >
        {initials(athlete.displayName)}
      </span>
      <label htmlFor={id} className="flex flex-1 cursor-pointer flex-col">
        <span className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
          {athlete.displayName}
        </span>
        <span className="mt-0.5 inline-block w-fit rounded-full bg-brand-50 px-2 py-px text-theme-xs font-medium text-brand-500 dark:bg-brand-500/15 dark:text-brand-accent">
          {GOAL_LABEL[athlete.goal]}
        </span>
      </label>
    </li>
  );
}

// ─── main modal ─────────────────────────────────────────────────────────────

interface BulkAssignModalProps {
  templateId: string;
  templateName: string;
  onClose: () => void;
}

export function BulkAssignModal({ templateId, templateName, onClose }: BulkAssignModalProps) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const [step, setStep] = useState<Step>(1);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [startDate, setStartDate] = useState(todayIso);
  const [coachNotes, setCoachNotes] = useState("");

  const { data, isLoading: athletesLoading } = useAthletes("active");
  const activeAthletes: Athlete[] = data ?? [];
  const filteredAthletes = activeAthletes.filter((a) =>
    a.displayName.toLowerCase().includes(search.toLowerCase()),
  );

  const toast = useToast();
  const mutation = useBulkAssign(templateId);

  // Focus trap: focus the dialog on mount, return on close
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => {
      previouslyFocused?.focus();
    };
  }, []);

  // Esc closes
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable || focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => lockBodyScroll(), []);

  // ── step 1 helpers ──
  function toggleAll() {
    if (selectedIds.size === filteredAthletes.length && filteredAthletes.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredAthletes.map((a) => a.id)));
    }
  }

  function toggleAthlete(id: string, checked: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  // ── step 2 → 3 ──
  function handleConfirm() {
    const athleteIds = Array.from(selectedIds);
    mutation.mutate(
      { athleteIds, startDate, coachNotes: coachNotes.trim() || undefined },
      {
        onSuccess: (data) => {
          const succeeded = data.items.length;
          if (succeeded === athleteIds.length) {
            toast.success(
              succeeded > 1 ? `${succeeded} alunos receberam a ficha.` : "Aluno recebeu a ficha.",
            );
          } else {
            toast.warning(`${succeeded} de ${athleteIds.length} alunos receberam a ficha.`);
          }
        },
      },
    );
    setStep(3);
  }

  const isConflict = mutation.error instanceof ApiError && mutation.error.status === 422;
  const requestedCount = mutation.variables?.athleteIds.length ?? 0;

  // ── backdrop click ──
  function handleBackdropClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose();
  }

  const allFiltered =
    filteredAthletes.length > 0 && filteredAthletes.every((a) => selectedIds.has(a.id));

  return (
    /* backdrop */
    <div
      className="fixed inset-0 z-999999 flex items-center justify-center bg-gray-900/60 p-4"
      onClick={handleBackdropClick}
    >
      {/* dialog */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="flex w-full max-w-lg flex-col rounded-2xl bg-white shadow-xl dark:bg-gray-900"
        style={{ maxHeight: "90dvh" }}
      >
        {/* ── header ── */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-800">
          <div>
            <h2 id={headingId} className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
              Enviar p/ turma
            </h2>
            <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400 truncate max-w-xs">
              {templateName}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-300"
          >
            {/* × icon */}
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* ── step indicator ── */}
        <div className="flex gap-1 px-6 py-3" aria-label="Etapas">
          {([1, 2, 3] as Step[]).map((s) => (
            <div
              key={s}
              aria-current={step === s ? "step" : undefined}
              className={`h-1 flex-1 rounded-full transition-colors ${
                step >= s ? "bg-brand-500" : "bg-gray-200 dark:bg-gray-700"
              }`}
            />
          ))}
        </div>

        {/* ────────────────────────────────────────────────────────────────── */}
        {/* STEP 1 — seleção de alunos                                        */}
        {/* ────────────────────────────────────────────────────────────────── */}
        {step === 1 && (
          <>
            <div className="flex-1 overflow-y-auto">
              {/* search */}
              <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                <label htmlFor="bulk-search" className="sr-only">
                  Buscar aluno por nome
                </label>
                <input
                  id="bulk-search"
                  type="search"
                  placeholder="Buscar aluno…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-theme-sm text-gray-800 placeholder-gray-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-400/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
                />
              </div>

              {/* select all / clear */}
              {!athletesLoading && filteredAthletes.length > 0 && (
                <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-2 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={toggleAll}
                    className="text-theme-xs font-medium text-brand-500 hover:underline"
                  >
                    {allFiltered ? "Limpar" : "Selecionar todos"}
                  </button>
                </div>
              )}

              {/* athlete list */}
              {athletesLoading ? (
                <div className="space-y-2 p-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-10 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800"
                    />
                  ))}
                </div>
              ) : filteredAthletes.length === 0 ? (
                <p className="px-4 py-6 text-center text-theme-sm text-gray-500 dark:text-gray-400">
                  {search ? "Nenhum aluno encontrado." : "Nenhum aluno ativo."}
                </p>
              ) : (
                <ul role="list" aria-label="Lista de alunos ativos">
                  {filteredAthletes.map((athlete) => (
                    <AthleteRow
                      key={athlete.id}
                      athlete={athlete}
                      checked={selectedIds.has(athlete.id)}
                      onChange={(checked) => toggleAthlete(athlete.id, checked)}
                    />
                  ))}
                </ul>
              )}
            </div>

            {/* footer step 1 */}
            <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4 dark:border-gray-800">
              <span className="text-theme-xs text-gray-500 dark:text-gray-400">
                {selectedIds.size === 0
                  ? "Nenhum aluno selecionado"
                  : `${selectedIds.size} aluno${selectedIds.size > 1 ? "s" : ""} selecionado${selectedIds.size > 1 ? "s" : ""}`}
              </span>
              <button
                type="button"
                disabled={selectedIds.size === 0}
                onClick={() => setStep(2)}
                className="rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
                aria-disabled={selectedIds.size === 0}
              >
                Próximo &rsaquo;
              </button>
            </div>
          </>
        )}

        {/* ────────────────────────────────────────────────────────────────── */}
        {/* STEP 2 — configuração                                             */}
        {/* ────────────────────────────────────────────────────────────────── */}
        {step === 2 && (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* startDate */}
              <div>
                <DatePicker
                  id="bulk-start-date"
                  label="Data de início"
                  value={startDate}
                  onChange={setStartDate}
                  required
                />
              </div>

              {/* coachNotes */}
              <div>
                <label
                  htmlFor="bulk-notes"
                  className="mb-1.5 block text-theme-xs font-medium text-gray-700 dark:text-gray-300"
                >
                  Observações do coach{" "}
                  <span className="font-normal text-gray-400">(opcional)</span>
                </label>
                <textarea
                  id="bulk-notes"
                  value={coachNotes}
                  onChange={(e) => setCoachNotes(e.target.value.slice(0, 280))}
                  rows={4}
                  maxLength={280}
                  placeholder="Ex.: Aumentar carga na semana 3…"
                  className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-theme-sm text-gray-800 placeholder-gray-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-400/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
                />
                <p className="mt-1 text-right text-theme-xs text-gray-400">
                  {coachNotes.length}/280
                </p>
              </div>
            </div>

            {/* footer step 2 */}
            <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4 dark:border-gray-800">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-theme-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                &lsaquo; Voltar
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={!startDate}
                className="rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Confirmar
              </button>
            </div>
          </>
        )}

        {/* ────────────────────────────────────────────────────────────────── */}
        {/* STEP 3 — resultados                                               */}
        {/* ────────────────────────────────────────────────────────────────── */}
        {step === 3 && (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {mutation.isPending && (
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                  <span
                    className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500"
                    aria-hidden="true"
                  />
                  <p className="text-theme-sm text-gray-500 dark:text-gray-400">
                    Atribuindo treinos…
                  </p>
                </div>
              )}

              {mutation.isError && (
                <InlineError>
                  {isConflict
                    ? "Alguns alunos já possuem plano ativo."
                    : "Não foi possível atribuir. Tente novamente."}
                </InlineError>
              )}

              {mutation.isSuccess && (
                <div role="status" aria-live="polite">
                  <div className="flex items-center gap-3 rounded-xl border border-success-200 bg-success-50 p-4 dark:border-success-500/30 dark:bg-success-500/10">
                    <svg
                      className="h-5 w-5 shrink-0 text-success-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <p className="text-theme-sm font-medium text-success-700 dark:text-success-400">
                      {mutation.data.items.length === requestedCount
                        ? `${mutation.data.items.length} aluno${mutation.data.items.length > 1 ? "s" : ""} atribuído${mutation.data.items.length > 1 ? "s" : ""} com sucesso.`
                        : `${mutation.data.items.length} de ${requestedCount} alunos receberam a ficha.`}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* footer step 3 */}
            <div className="flex justify-end border-t border-gray-200 px-6 py-4 dark:border-gray-800">
              {mutation.isPending ? (
                <button
                  type="button"
                  disabled
                  aria-busy="true"
                  className="rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white opacity-60"
                >
                  Aguarde…
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600"
                >
                  Concluir
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
