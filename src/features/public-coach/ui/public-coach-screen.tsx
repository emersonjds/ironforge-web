"use client";

import Link from "next/link";
import { SPECIALTY_LABELS } from "@/entities/coach-profile";
import { Card } from "@/shared/ui/card";
import { Logo } from "@/shared/ui/logo";
import { usePublicCoach } from "../api/use-public-coach";

interface Props {
  slug: string;
}

// ── Loading skeleton ─────────────────────────────────────────────────────────

function PublicCoachSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando perfil do personal"
      className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-900"
    >
      <div className="w-full max-w-lg animate-pulse">
        <Card className="p-6 sm:p-8">
          <div className="flex items-center gap-4">
            {/* Avatar circle */}
            <div className="size-16 shrink-0 rounded-full bg-gray-200 dark:bg-gray-700" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-2/3 rounded bg-gray-200 dark:bg-gray-700" />
              <div className="h-4 w-1/2 rounded bg-gray-200 dark:bg-gray-700" />
              <div className="h-3 w-1/3 rounded bg-gray-200 dark:bg-gray-700" />
            </div>
          </div>
          <div className="mt-5 space-y-2">
            <div className="h-3 w-full rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-3 w-5/6 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-3 w-4/6 rounded bg-gray-200 dark:bg-gray-700" />
          </div>
          <div className="mt-6 h-10 rounded-lg bg-gray-200 dark:bg-gray-700" />
        </Card>
      </div>
    </div>
  );
}

// ── Not-found state ──────────────────────────────────────────────────────────

function PublicCoachNotFound() {
  return (
    <main
      role="status"
      className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 dark:bg-gray-900"
    >
      <Logo size={48} className="mb-6" />
      <h1 className="mb-3 text-title-sm font-bold text-gray-800 dark:text-white/90">
        Personal não encontrado
      </h1>
      <p className="mb-8 max-w-xs text-center text-theme-sm text-gray-500 dark:text-gray-400">
        O link pode estar errado ou o personal saiu do ar.
      </p>
      <Link
        href="/"
        className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-3 text-theme-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 hover:text-gray-800 dark:border-stroke-dark dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.04] dark:hover:text-gray-200"
      >
        Voltar para a IronForge
      </Link>
    </main>
  );
}

// ── Main screen ──────────────────────────────────────────────────────────────

export function PublicCoachScreen({ slug }: Props) {
  const { data, isLoading, isError } = usePublicCoach(slug);

  if (isLoading) return <PublicCoachSkeleton />;
  if (isError || !data) return <PublicCoachNotFound />;

  const firstName = data.displayName.trim().split(" ")[0] || data.displayName;
  const initial = data.displayName.trim().charAt(0) || "?";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 py-12 dark:bg-gray-900">
      <main className="w-full max-w-lg">
        <Card className="p-6 sm:p-8">
          {/* Avatar + identity */}
          <div className="flex items-center gap-4">
            {data.avatarUrl ? (
              // biome-ignore lint/performance/noImgElement: remote thumbnail from an arbitrary host, next/image needs a known domain
              <img
                src={data.avatarUrl}
                alt={data.displayName}
                className="size-16 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div
                aria-hidden
                className="flex size-16 shrink-0 items-center justify-center rounded-full bg-brand-500 text-title-sm font-bold text-white dark:bg-brand-on-dark dark:text-brand-on-dark-text"
              >
                {initial}
              </div>
            )}

            <div>
              <h1 className="text-title-sm font-bold text-gray-800 dark:text-white/90">
                {data.displayName}
              </h1>

              {/* Specialty chips */}
              {data.specialties.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {data.specialties.map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-brand-50 px-2.5 py-0.5 text-theme-xs font-medium text-brand-500 dark:bg-brand-500/15 dark:text-brand-accent"
                    >
                      {SPECIALTY_LABELS[s]}
                    </span>
                  ))}
                </div>
              )}

              {data.cref && (
                <p className="mt-1 text-theme-xs text-gray-400">
                  CREF {data.cref}
                </p>
              )}
            </div>
          </div>

          {/* Bio */}
          {data.bio && (
            <p className="mt-5 text-theme-sm leading-relaxed text-gray-600 dark:text-gray-300">
              {data.bio}
            </p>
          )}

          {/* CTA */}
          <Link
            href={`/signup?coach=${encodeURIComponent(slug)}`}
            className="btn-primary mt-6 flex w-full items-center justify-center px-4 py-2.5 text-theme-sm"
          >
            Treinar com {firstName}
          </Link>
        </Card>
      </main>

      {/* Branded footer */}
      <p className="mt-8 text-theme-xs text-gray-400 dark:text-gray-500">
        Feito com IronForge
      </p>
    </div>
  );
}
