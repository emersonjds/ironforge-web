"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOffset(0);
    setItems([]);
  }, [debounced]);

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ["exercises", "search", debounced, offset],
    queryFn: () => getExercises({ search: debounced || undefined, limit: PAGE_SIZE, offset }),
  });

  useEffect(() => {
    // Acumula páginas conforme o usuário pede "carregar mais" — a página
    // recém-chegada precisa se somar ao que já está na tela, não substituí-lo.
    if (!data) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems((prev) => (offset === 0 ? data.items : [...prev, ...data.items]));
  }, [data, offset]);

  const hasMore = data ? offset + data.items.length < data.total : false;

  return {
    items,
    isLoading: isLoading && offset === 0,
    isLoadingMore: isFetching && offset > 0,
    isError,
    hasMore,
    loadMore: () => setOffset((o) => o + PAGE_SIZE),
  };
}

interface ExercisePickerProps {
  triggerId: string;
  value: string;
  onChange: (id: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  excludeId?: string;
}

export function ExercisePicker({ triggerId, value, onChange, invalid, disabled, excludeId }: ExercisePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const { items: foundItems, isLoading, isLoadingMore, isError, hasMore, loadMore } = useExerciseSearch(query);
  const items = excludeId ? foundItems.filter((candidate) => candidate.id !== excludeId) : foundItems;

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
              <p role="status" className="px-2 py-3 text-center text-theme-xs text-gray-400">
                Carregando…
              </p>
            ) : isError ? (
              <p role="alert" className="px-2 py-3 text-center text-theme-xs text-error-500">
                Não foi possível buscar exercícios.
              </p>
            ) : items.length === 0 ? (
              <p className="px-2 py-3 text-center text-theme-xs text-gray-400">Nenhum exercício encontrado.</p>
            ) : (
              <ul>
                {items.map((ex) => (
                  <li key={ex.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={ex.id === value}
                      onClick={() => selectExercise(ex)}
                      className={`flex w-full items-center rounded-md px-2 py-1.5 text-left text-theme-sm hover:bg-gray-50 dark:hover:bg-white/[0.04] ${
                        ex.id === value
                          ? "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-accent"
                          : "text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      {ex.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {hasMore && !isError && (
              <button
                type="button"
                onClick={loadMore}
                disabled={isLoadingMore}
                className="mt-1 w-full rounded-md px-2 py-1.5 text-center text-theme-xs font-medium text-brand-500 hover:bg-gray-50 disabled:opacity-50 dark:hover:bg-white/[0.04]"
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
