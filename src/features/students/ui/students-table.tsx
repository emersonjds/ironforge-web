"use client";

import Image from "next/image";
import Link from "next/link";
import type { Athlete } from "@/entities/athlete";
import { Card } from "@/shared/ui/card";

const GOAL_LABEL: Record<Athlete["goal"], string> = {
  hypertrophy: "Hipertrofia",
  strength: "Força",
  cutting: "Cutting",
  recomp: "Recomp",
};
const LEVEL_LABEL: Record<Athlete["experienceLevel"], string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  });
}

function formatWeight(kg: number | null): string {
  return kg == null ? "—" : `${kg} kg`;
}

function EditIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"
      />
    </svg>
  );
}

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function Avatar({ athlete }: { athlete: Athlete }) {
  if (athlete.avatarUrl) {
    return (
      <Image
        src={athlete.avatarUrl}
        alt=""
        width={36}
        height={36}
        unoptimized
        className="size-9 shrink-0 rounded-full object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-theme-xs font-semibold text-brand-500 dark:bg-brand-500/15 dark:text-brand-accent"
    >
      {initials(athlete.displayName)}
    </span>
  );
}

function RemoveIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 7h12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-8 0 1 12a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-12"
      />
    </svg>
  );
}

// ── StudentsTable ────────────────────────────────────────────────────────────

const SECONDARY_CELL = "hidden sm:table-cell";
const COLS: readonly {
  label: string;
  secondary?: boolean;
  trailing?: boolean;
}[] = [
  { label: "Aluno" },
  { label: "Objetivo", secondary: true },
  { label: "Nível", secondary: true },
  { label: "Peso", secondary: true },
  { label: "Início", secondary: true },
  { label: "Ações", trailing: true },
];

export interface StudentsTableProps {
  items: Athlete[];
  isLoading?: boolean;
  onRemove: (athlete: Athlete) => void;
}

export function StudentsTable({
  items,
  isLoading,
  onRemove,
}: StudentsTableProps) {
  return (
    <Card className="overflow-x-auto rounded-xl">
      <table
        className="min-w-full text-left"
        aria-busy={isLoading ? true : undefined}
      >
        <thead>
          <tr className="border-b border-gray-200 dark:border-stroke-dark">
            {COLS.map((c) => (
              <th
                key={c.label}
                scope="col"
                className={`px-5 py-3 text-theme-xs font-medium text-gray-500 dark:text-gray-400 ${c.secondary ? SECONDARY_CELL : ""} ${c.trailing ? "text-right" : ""}`}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={`sk-${i}`}>
                  {COLS.map((c) => (
                    <td
                      key={c.label}
                      className={`px-5 py-4 ${c.secondary ? SECONDARY_CELL : ""}`}
                    >
                      <div className="h-4 w-24 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
                    </td>
                  ))}
                </tr>
              ))
            : items.map((a) => {
                const isSuspended = a.status === "suspended";
                const isPending = a.status === "pending";
                return (
                  <tr
                    key={a.id}
                    className="hover:bg-gray-50 dark:hover:bg-white/[0.02]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar athlete={a} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/students/${a.id}`}
                              className="text-theme-sm font-medium text-brand-500 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-brand-accent"
                            >
                              {a.displayName}
                            </Link>
                            {isSuspended && (
                              <span
                                title="Acesso ao app bloqueado"
                                className="inline-flex items-center rounded-full bg-warning-50 px-2 py-0.5 text-theme-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-400"
                              >
                                Suspenso
                              </span>
                            )}
                            {isPending && (
                              <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-theme-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                                Pendente
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-theme-xs text-gray-500 sm:hidden dark:text-gray-400">
                            {GOAL_LABEL[a.goal]} ·{" "}
                            {formatWeight(a.bodyweightKg)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td
                      className={`px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300 ${SECONDARY_CELL}`}
                    >
                      {GOAL_LABEL[a.goal]}
                    </td>
                    <td
                      className={`px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300 ${SECONDARY_CELL}`}
                    >
                      {LEVEL_LABEL[a.experienceLevel]}
                    </td>
                    <td
                      className={`px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300 ${SECONDARY_CELL}`}
                    >
                      {formatWeight(a.bodyweightKg)}
                    </td>
                    <td
                      className={`px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300 ${SECONDARY_CELL}`}
                    >
                      {formatDate(a.startedAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/students/${a.id}`}
                          aria-label={`Ver e editar ${a.displayName}`}
                          className="flex size-11 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-300"
                        >
                          <EditIcon />
                        </Link>
                        <button
                          type="button"
                          onClick={() => onRemove(a)}
                          aria-label={`Remover ${a.displayName}`}
                          className="flex size-11 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-error-50 hover:text-error-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-500 dark:hover:bg-error-500/10 dark:hover:text-error-400"
                        >
                          <RemoveIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
        </tbody>
      </table>
    </Card>
  );
}
