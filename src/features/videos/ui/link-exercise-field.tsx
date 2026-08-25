"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { useExercises } from "../api/use-exercises";
import { useExerciseDemos } from "../api/use-exercise-demos";

export interface LinkExerciseValue {
  exerciseId: string | null;
  exerciseName: string | null;
  isPrimary: boolean;
  coachNote: string | null;
}

interface LinkExerciseFieldProps {
  value: LinkExerciseValue;
  onChange: (value: LinkExerciseValue) => void;
  /** Exclui o próprio vídeo da checagem de "substitui X como principal" (edição in-place). */
  currentVideoId?: string | null;
  disabled?: boolean;
  showPrimaryOption?: boolean;
}

const NOTE_MAX = 280;

export function LinkExerciseField({ value, onChange, currentVideoId, disabled, showPrimaryOption = true }: LinkExerciseFieldProps) {
  const inputId = useId();
  const listboxId = useId();
  const noteId = useId();
  const resultsId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState(value.exerciseName ?? "");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const { data, isLoading } = useExercises(query);
  const options = data?.items ?? [];
  const { data: demos } = useExerciseDemos(value.exerciseId);
  const currentPrimary = demos?.find((d) => d.isPrimary && d.videoId !== currentVideoId);

  function selectExercise(id: string, name: string) {
    onChange({ ...value, exerciseId: id, exerciseName: name });
    setQuery(name);
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function clearExercise() {
    onChange({ ...value, exerciseId: null, exerciseName: null, isPrimary: false });
    setQuery("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!isOpen && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      setIsOpen(true);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter") {
      if (isOpen && activeIndex >= 0 && options[activeIndex]) {
        event.preventDefault();
        selectExercise(options[activeIndex].id, options[activeIndex].name);
      }
    } else if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <div className="space-y-3" ref={containerRef}>
      <div>
        <label htmlFor={inputId} className="mb-1.5 block text-theme-sm font-medium text-gray-700 dark:text-gray-300">
          Exercício
        </label>
        <div className="relative">
          <input
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-activedescendant={activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined}
            aria-describedby={resultsId}
            autoComplete="off"
            disabled={disabled}
            value={query}
            placeholder="Buscar exercício…"
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
              if (value.exerciseId) onChange({ ...value, exerciseId: null, exerciseName: null });
            }}
            onKeyDown={handleKeyDown}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-theme-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90 dark:placeholder:text-gray-500"
          />
          {value.exerciseId && (
            <button
              type="button"
              onClick={clearExercise}
              aria-label="Remover exercício selecionado"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
            >
              ✕
            </button>
          )}
          {isOpen && (
            <ul
              id={listboxId}
              role="listbox"
              aria-label="Exercícios encontrados"
              className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-stroke-dark dark:bg-gray-900"
            >
              {isLoading ? (
                <li className="px-3 py-2 text-theme-sm text-gray-400">Buscando…</li>
              ) : options.length === 0 ? (
                <li className="px-3 py-2 text-theme-sm text-gray-400">Nenhum exercício encontrado.</li>
              ) : (
                options.map((option, index) => (
                  <li
                    key={option.id}
                    id={`${listboxId}-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectExercise(option.id, option.name);
                    }}
                    className={`cursor-pointer px-3 py-2 text-theme-sm ${
                      index === activeIndex
                        ? "bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-accent"
                        : "text-gray-700 dark:text-gray-200"
                    }`}
                  >
                    {option.name}
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
        <p id={resultsId} role="status" aria-live="polite" className="sr-only">
          {isOpen && !isLoading ? `${options.length} exercícios encontrados` : ""}
        </p>
      </div>

      {value.exerciseId && (
        <>
          {showPrimaryOption && (
            <>
              <label className="flex items-start gap-2 text-theme-sm text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={value.isPrimary}
                  onChange={(e) => onChange({ ...value, isPrimary: e.target.checked })}
                  className="mt-0.5 size-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500/30 dark:border-gray-600"
                />
                Usar como demonstração principal deste exercício
              </label>
              {value.isPrimary && currentPrimary && (
                <p role="status" className="text-theme-xs text-gray-500 dark:text-gray-400">
                  ⓘ Substitui «{currentPrimary.title}» como principal.
                </p>
              )}
            </>
          )}

          <div>
            <label htmlFor={noteId} className="mb-1.5 block text-theme-sm font-medium text-gray-700 dark:text-gray-300">
              Nota para o aluno <span className="font-normal text-gray-400">(opcional)</span>
            </label>
            <textarea
              id={noteId}
              rows={2}
              maxLength={NOTE_MAX}
              value={value.coachNote ?? ""}
              onChange={(e) => onChange({ ...value, coachNote: e.target.value || null })}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-theme-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
            />
            <p className="mt-1 text-right text-theme-xs text-gray-400">
              {(value.coachNote ?? "").length}/{NOTE_MAX}
            </p>
          </div>
        </>
      )}

      {!value.exerciseId && (
        <p className="text-theme-xs text-warning-700 dark:text-warning-400">
          Sem exercício este vídeo não aparece para nenhum aluno.
        </p>
      )}
    </div>
  );
}
