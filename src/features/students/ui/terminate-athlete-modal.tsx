"use client";

import { useState, useId, useEffect, useRef } from "react";
import { Modal } from "@/components/ui/modal";
import type { AthleteListItem } from "@/entities/athlete";
import { useTerminateAthlete } from "../api/use-terminate-athlete";

interface TerminateAthleteModalProps {
  athlete: AthleteListItem | null;
  onClose: () => void;
}

/**
 * Modal de confirmação destrutiva para encerrar o acompanhamento de um aluno.
 *
 * 2 passos:
 *   1. Apresenta o impacto e exige digitação do nome para confirmar (fricção intencional).
 *   2. Após encerramento, exibe confirmação e fecha.
 */
export function TerminateAthleteModal({ athlete, onClose }: TerminateAthleteModalProps) {
  const isOpen = athlete !== null;
  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-lg mx-4">
      {athlete && (
        <ModalContent key={athlete.athleteId} athlete={athlete} onClose={onClose} />
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Inner content — keyed por athleteId para reset limpo entre aberturas
// ---------------------------------------------------------------------------

function ModalContent({
  athlete,
  onClose,
}: {
  athlete: AthleteListItem;
  onClose: () => void;
}) {
  const confirmInputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const [confirmText, setConfirmText] = useState("");
  const { mutate, isPending, isError, isSuccess } = useTerminateAthlete();

  const EXPECTED = athlete.displayName.trim();
  const isConfirmed = confirmText.trim() === EXPECTED;

  // Foca o input de confirmação ao montar
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Fecha automaticamente após sucesso com pequeno delay para o usuário ler
  useEffect(() => {
    if (!isSuccess) return;
    const t = setTimeout(onClose, 1500);
    return () => clearTimeout(t);
  }, [isSuccess, onClose]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isConfirmed || isPending) return;
    mutate(athlete.athleteId);
  }

  if (isSuccess) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center p-8 text-center"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
          <svg
            aria-hidden="true"
            className="size-7 text-gray-500 dark:text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25V9m-3 0h13.5M5.625 9l.75 10.5h11.25L18.375 9"
            />
          </svg>
        </div>
        <p className="mt-4 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
          Acompanhamento encerrado.
        </p>
        <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
          {athlete.displayName} foi removido da sua lista de alunos.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-8">
      {/* Ícone destrutivo */}
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-error-100 dark:bg-error-500/15">
        <svg
          aria-hidden="true"
          className="size-6 text-error-600 dark:text-error-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          />
        </svg>
      </div>

      <h2 className="mt-4 text-title-sm font-semibold text-gray-800 dark:text-white/90">
        Encerrar acompanhamento
      </h2>
      <p className="mt-2 text-theme-sm text-gray-500 dark:text-gray-400">
        Você está encerrando o acompanhamento de{" "}
        <span className="font-semibold text-gray-800 dark:text-white/90">
          {athlete.displayName}
        </span>
        . O aluno perderá acesso imediato ao seu conteúdo. Esta ação não pode ser desfeita.
      </p>

      {isError && (
        <div
          id={errorId}
          role="alert"
          className="mt-4 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-theme-sm text-error-600 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400"
        >
          Não foi possível encerrar. Tente novamente.
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor={confirmInputId}
            className="block text-theme-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Digite{" "}
            <span className="font-mono font-semibold text-gray-900 dark:text-white">
              {EXPECTED}
            </span>{" "}
            para confirmar
          </label>
          <input
            ref={inputRef}
            id={confirmInputId}
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            aria-describedby={isError ? errorId : undefined}
            autoComplete="off"
            spellCheck={false}
            className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-theme-sm text-gray-800 shadow-sm focus:border-error-400 focus:outline-none focus:ring-2 focus:ring-error-400/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
          />
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-theme-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!isConfirmed || isPending}
            className="rounded-lg bg-error-600 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-error-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-error-500 dark:hover:bg-error-600"
          >
            {isPending ? "Encerrando…" : "Confirmar encerramento"}
          </button>
        </div>
      </form>
    </div>
  );
}
