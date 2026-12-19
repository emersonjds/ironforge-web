"use client";

import { useId, useState } from "react";
import DatePicker from "@/components/form/date-picker";
import Checkbox from "@/components/form/input/Checkbox";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import type { Athlete } from "@/entities/athlete";
import { useAthletes } from "@/entities/athlete";
import { GOAL_LABEL, type WeekConfig } from "@/entities/plan";
import { ApiError } from "@/shared/lib/api/client";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useBulkAssign } from "../api/use-bulk-assign";
import { WeekConfigsEditor } from "./week-configs-editor";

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

interface AthleteRowProps {
  athlete: Athlete;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function AthleteRow({ athlete, checked, onChange }: AthleteRowProps) {
  return (
    <li className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-white/[0.03]">
      <Checkbox
        checked={checked}
        onChange={onChange}
        aria-label={`Selecionar ${athlete.displayName}`}
      />
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-theme-xs font-semibold text-brand-600 dark:bg-brand-500/20 dark:text-brand-accent"
      >
        {initials(athlete.displayName)}
      </span>
      <div className="flex flex-1 flex-col">
        <span className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
          {athlete.displayName}
        </span>
        <span className="mt-0.5 inline-block w-fit rounded-full bg-brand-50 px-2 py-px text-theme-xs font-medium text-brand-500 dark:bg-brand-500/15 dark:text-brand-accent">
          {GOAL_LABEL[athlete.goal]}
        </span>
      </div>
    </li>
  );
}

interface BulkAssignModalProps {
  templateId: string;
  templateName: string;
  weeks: number;
  onClose: () => void;
}

export function BulkAssignModal({
  templateId,
  templateName,
  weeks,
  onClose,
}: BulkAssignModalProps) {
  const [weekConfigs, setWeekConfigs] = useState<WeekConfig[]>([]);
  const headingId = useId();

  const [step, setStep] = useState<Step>(1);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [startDate, setStartDate] = useState(todayIso);
  const [coachNotes, setCoachNotes] = useState("");

  const {
    items: filteredAthletes,
    isLoading: athletesLoading,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    total,
  } = useAthletes({ status: "active", search });

  const toast = useToast();
  const mutation = useBulkAssign(templateId);

  function toggleAll() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const athlete of filteredAthletes) {
        if (allFiltered) next.delete(athlete.id);
        else next.add(athlete.id);
      }
      return next;
    });
  }

  function toggleAthlete(id: string, checked: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function handleConfirm() {
    const athleteIds = Array.from(selectedIds);
    mutation.mutate(
      {
        athleteIds,
        startDate,
        coachNotes: coachNotes.trim() || undefined,
        ...(weekConfigs.length > 0 && { weekConfigs }),
      },
      {
        onSuccess: (data) => {
          const succeeded = data.items.length;
          if (succeeded === athleteIds.length) {
            toast.success(
              succeeded > 1
                ? `${succeeded} alunos receberam a ficha.`
                : "Aluno recebeu a ficha.",
            );
          } else {
            toast.warning(
              `${succeeded} de ${athleteIds.length} alunos receberam a ficha.`,
            );
          }
        },
      },
    );
    setStep(3);
  }

  const isConflict =
    mutation.error instanceof ApiError && mutation.error.status === 422;
  const requestedCount = mutation.variables?.athleteIds.length ?? 0;
  const allFiltered =
    filteredAthletes.length > 0 &&
    filteredAthletes.every((a) => selectedIds.has(a.id));

  return (
    <Modal
      isOpen
      onClose={onClose}
      className="max-w-lg mx-4"
      ariaLabelledBy={headingId}
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="border-b border-gray-200 px-6 py-4 pr-14 dark:border-gray-800">
          <h2
            id={headingId}
            className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
          >
            Enviar p/ turma
          </h2>
          <p className="mt-0.5 max-w-xs truncate text-theme-xs text-gray-500 dark:text-gray-400">
            {templateName}
          </p>
        </div>

        <ol className="flex gap-1 px-6 py-3" aria-label="Etapas">
          {([1, 2, 3] as Step[]).map((s) => (
            <li
              key={s}
              aria-current={step === s ? "step" : undefined}
              className={`h-1 flex-1 rounded-full transition-colors ${
                step >= s ? "bg-brand-500" : "bg-gray-200 dark:bg-gray-700"
              }`}
            />
          ))}
        </ol>

        {step === 1 && (
          <>
            <div className="flex-1 overflow-y-auto">
              <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                <Label htmlFor="bulk-search" className="sr-only">
                  Buscar aluno por nome
                </Label>
                <Input
                  id="bulk-search"
                  type="search"
                  placeholder="Buscar aluno…"
                  maxLength={100}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {!athletesLoading && filteredAthletes.length > 0 && (
                <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-2 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={toggleAll}
                    className="text-theme-xs font-medium text-brand-500 hover:underline"
                  >
                    {allFiltered
                      ? "Limpar"
                      : hasNextPage
                        ? `Selecionar ${filteredAthletes.length} de ${total}`
                        : "Selecionar todos"}
                  </button>
                </div>
              )}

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
                <ul aria-label="Lista de alunos ativos">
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

              {hasNextPage && !athletesLoading && (
                <div className="px-4 py-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    disabled={isFetchingNextPage}
                    onClick={() => fetchNextPage()}
                  >
                    {isFetchingNextPage ? "Carregando…" : "Carregar mais"}
                  </Button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4 dark:border-gray-800">
              <span className="text-theme-xs text-gray-500 dark:text-gray-400">
                {selectedIds.size === 0
                  ? "Nenhum aluno selecionado"
                  : `${selectedIds.size} aluno${selectedIds.size > 1 ? "s" : ""} selecionado${selectedIds.size > 1 ? "s" : ""}`}
              </span>
              <Button
                size="sm"
                disabled={selectedIds.size === 0}
                onClick={() => setStep(2)}
              >
                Próximo &rsaquo;
              </Button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <DatePicker
                id="bulk-start-date"
                label="Data de início"
                value={startDate}
                onChange={setStartDate}
                required
              />

              <div>
                <Label htmlFor="bulk-notes">
                  Observações do coach{" "}
                  <span className="font-normal text-gray-400">(opcional)</span>
                </Label>
                <TextArea
                  id="bulk-notes"
                  value={coachNotes}
                  onChange={(value) => setCoachNotes(value.slice(0, 280))}
                  rows={4}
                  maxLength={280}
                  placeholder="Ex.: Aumentar carga na semana 3…"
                />
                <p className="mt-1 text-right text-theme-xs text-gray-400">
                  {coachNotes.length}/280
                </p>
              </div>

              <WeekConfigsEditor
                weeks={weeks}
                value={weekConfigs}
                onChange={setWeekConfigs}
              />
            </div>

            <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4 dark:border-gray-800">
              <Button size="sm" variant="outline" onClick={() => setStep(1)}>
                &lsaquo; Voltar
              </Button>
              <Button size="sm" onClick={handleConfirm} disabled={!startDate}>
                Confirmar
              </Button>
            </div>
          </>
        )}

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

            <div className="flex justify-end border-t border-gray-200 px-6 py-4 dark:border-gray-800">
              <Button size="sm" disabled={mutation.isPending} onClick={onClose}>
                {mutation.isPending ? "Aguarde…" : "Concluir"}
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
