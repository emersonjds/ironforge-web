"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { getExercise, getExercises } from "@/shared/lib/api/exercises";
import type { Exercise } from "../schema";

const PAGE_SIZE = 20;
const DEBOUNCE_MS = 300;

function useExerciseSearch(rawQuery: string) {
  const [debounced, setDebounced] = useState(rawQuery);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(rawQuery), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [rawQuery]);

  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<Exercise[]>([]);

  useEffect(() => {
    // Nova busca — reinicia paginação. Efeito genuíno: sincroniza estado
    // local com uma mudança externa (o texto após debounce), não um cálculo.
    setOffset(0);
    setItems([]);
  }, [debounced]);

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ["exercises", "search", debounced, offset],
    queryFn: () =>
      getExercises({
        search: debounced || undefined,
        limit: PAGE_SIZE,
        offset,
      }),
  });

  useEffect(() => {
    // Acumula páginas conforme o usuário pede "carregar mais" — a página
    // recém-chegada precisa se somar ao que já está na tela, não substituí-lo.
    if (!data) return;
    setItems((prev) => (offset === 0 ? data.items : [...prev, ...data.items]));
  }, [data, offset]);

  const hasMore = data ? offset + data.items.length < data.total : false;

  return {
    items,
    searching: !!debounced,
    isLoading: isLoading && offset === 0,
    isLoadingMore: isFetching && offset > 0,
    isError,
    hasMore,
    loadMore: () => setOffset((o) => o + PAGE_SIZE),
  };
}

const exerciseLabel = (exercise: Exercise) =>
  [exercise.name, exercise.variationType, exercise.equipmentDetail]
    .filter(Boolean)
    .join(" · ");

interface ExerciseOptionProps {
  exercise: Exercise;
  selected: boolean;
  baseName?: string;
  onSelect: (exercise: Exercise) => void;
}

function ExerciseOption({
  exercise,
  selected,
  baseName,
  onSelect,
}: ExerciseOptionProps) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={() => onSelect(exercise)}
      className={`flex min-h-11 w-full min-w-0 flex-col justify-center rounded-md px-2 py-1.5 text-left text-theme-sm hover:bg-gray-50 dark:hover:bg-white/[0.04] ${
        selected
          ? "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-accent"
          : "text-gray-700 dark:text-gray-300"
      }`}
    >
      <span>{exerciseLabel(exercise)}</span>
      {baseName && (
        <span className="text-theme-xs text-gray-500 dark:text-gray-400">
          Variação de {baseName}
        </span>
      )}
    </button>
  );
}

interface VariationGroupProps {
  base: Exercise;
  value: string;
  excludeId?: string;
  onSelect: (exercise: Exercise) => void;
}

function VariationGroup({
  base,
  value,
  excludeId,
  onSelect,
}: VariationGroupProps) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["exercises", "variations", base.id],
    queryFn: () => getExercises({ baseExerciseId: base.id, limit: 100 }),
  });
  const variations =
    data?.items.filter((variation) => variation.id !== excludeId) ?? [];

  if (isLoading)
    return (
      <p role="status" className="px-2 py-2 text-theme-xs text-gray-400">
        Carregando…
      </p>
    );
  if (isError)
    return (
      <p role="alert" className="px-2 py-2 text-theme-xs text-error-500">
        Não foi possível carregar as variações.
      </p>
    );
  if (variations.length === 0)
    return (
      <p className="px-2 py-2 text-theme-xs text-gray-400">Nenhuma variação.</p>
    );
  return (
    // biome-ignore lint/a11y/useSemanticElements: ARIA group of options inside a listbox; fieldset is not allowed there
    <ul
      role="group"
      aria-label={`Variações de ${base.name}`}
      className="ml-3 border-l border-gray-200 pl-2 dark:border-gray-700"
    >
      {variations.map((variation) => (
        <li key={variation.id}>
          <ExerciseOption
            exercise={variation}
            selected={variation.id === value}
            onSelect={onSelect}
          />
        </li>
      ))}
    </ul>
  );
}

interface ExercisePickerProps {
  triggerId: string;
  value: string;
  onChange: (id: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  excludeId?: string;
}

export function ExercisePicker({
  triggerId,
  value,
  onChange,
  invalid,
  disabled,
  excludeId,
}: ExercisePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const {
    items: foundItems,
    searching,
    isLoading,
    isLoadingMore,
    isError,
    hasMore,
    loadMore,
  } = useExerciseSearch(query);
  const items = foundItems.filter(
    (candidate) =>
      candidate.id !== excludeId && (searching || !candidate.baseExerciseId),
  );
  const nameById = new Map(
    foundItems.map((exercise) => [exercise.id, exercise.name]),
  );
  const basesWithVariations = new Set(
    foundItems.map((exercise) => exercise.baseExerciseId),
  );

  function toggleGroup(id: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  const { data: selected } = useQuery({
    queryKey: ["exercise", value],
    queryFn: () => getExercise(value),
    enabled: !!value,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => searchRef.current?.focus(), 0);
    return () => clearTimeout(t);
  }, [open]);

  function handlePanelKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  }

  function selectExercise(ex: Exercise) {
    onChange(ex.id);
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-theme-sm text-gray-800 focus-visible:outline-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-800 dark:text-white/90 ${
          invalid ? "border-error-400" : "border-gray-200 dark:border-gray-700"
        } bg-white`}
      >
        <span className={`truncate ${selected ? "" : "text-gray-400"}`}>
          {selected ? selected.name : value ? "Carregando…" : "Selecione"}
        </span>
        <svg
          aria-hidden="true"
          className="size-4 shrink-0 text-gray-400"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Exercícios"
          onKeyDown={handlePanelKeyDown}
          className="absolute left-0 top-full z-20 mt-1 w-64 rounded-lg border border-gray-200 bg-white p-2 shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <label htmlFor={`${triggerId}-search`} className="sr-only">
            Buscar exercício
          </label>
          <input
            ref={searchRef}
            id={`${triggerId}-search`}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar exercício…"
            className="mb-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-theme-sm text-gray-800 focus-visible:outline-2 focus-visible:outline-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"
          />

          <div className="max-h-56 overflow-y-auto">
            {isLoading ? (
              <p
                role="status"
                className="px-2 py-3 text-center text-theme-xs text-gray-400"
              >
                Carregando…
              </p>
            ) : isError ? (
              <p
                role="alert"
                className="px-2 py-3 text-center text-theme-xs text-error-500"
              >
                Não foi possível buscar exercícios.
              </p>
            ) : items.length === 0 ? (
              <p className="px-2 py-3 text-center text-theme-xs text-gray-400">
                Nenhum exercício encontrado.
              </p>
            ) : (
              <ul>
                {items.map((ex) => (
                  <li key={ex.id}>
                    <div className="flex items-center gap-1">
                      <ExerciseOption
                        exercise={ex}
                        selected={ex.id === value}
                        baseName={
                          searching && ex.baseExerciseId
                            ? nameById.get(ex.baseExerciseId)
                            : undefined
                        }
                        onSelect={selectExercise}
                      />
                      {!searching && basesWithVariations.has(ex.id) && (
                        <button
                          type="button"
                          aria-expanded={expanded.has(ex.id)}
                          aria-label={`Ver variações de ${ex.name}`}
                          onClick={() => toggleGroup(ex.id)}
                          className="min-h-11 shrink-0 rounded-md px-2 text-theme-xs font-medium text-brand-500 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-brand-500 dark:hover:bg-white/[0.04]"
                        >
                          Ver variações
                        </button>
                      )}
                    </div>
                    {!searching && expanded.has(ex.id) && (
                      <VariationGroup
                        base={ex}
                        value={value}
                        excludeId={excludeId}
                        onSelect={selectExercise}
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}

            {hasMore && !isError && (
              <button
                type="button"
                onClick={loadMore}
                disabled={isLoadingMore}
                className="mt-1 min-h-11 w-full rounded-md px-2 py-1.5 text-center text-theme-xs font-medium text-brand-500 hover:bg-gray-50 disabled:opacity-50 dark:hover:bg-white/[0.04]"
              >
                {isLoadingMore ? "Carregando…" : "Carregar mais"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
