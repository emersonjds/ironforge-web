"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import UserInfoCard, {
  type UserInfoField,
} from "@/components/user-profile/UserInfoCard";
import type { Athlete } from "@/entities/athlete";
import { useAthlete } from "@/entities/athlete";
import { CurrentDietCard } from "@/features/diets";
import { LoadEvolutionCard } from "@/features/load-evolution";
import { MeasurementsCard } from "@/features/measurements";
import { CurrentPlanCard } from "@/features/plans";
import {
  ConsistencyGridCard,
  WorkoutSessionsCard,
} from "@/features/workout-sessions";
import { ApiError } from "@/shared/lib/api/client";
import { Card } from "@/shared/ui/card";
import { TabList, TabPanel } from "@/shared/ui/tabs";
import { useActiveTab } from "../model/use-active-tab";
import { RemoveAthleteModal } from "./remove-athlete-modal";
import {
  GOAL_LABEL,
  LEVEL_LABEL,
  StudentProfileForm,
  useStudentProfileForm,
} from "./student-profile-form";
import { StudentProfileHeader } from "./student-profile-header";

const TAB_IDS = ["treinos", "dieta", "medidas", "perfil"] as const;
type TabId = (typeof TAB_IDS)[number];

const TAB_LABEL: Record<TabId, string> = {
  treinos: "Treinos",
  dieta: "Dieta",
  medidas: "Medidas",
  perfil: "Perfil",
};
const TABS = TAB_IDS.map((id) => ({ id, label: TAB_LABEL[id] }));
const ID_PREFIX = "student-tabs";

function isTabId(value: string): value is TabId {
  return (TAB_IDS as readonly string[]).includes(value);
}

/**
 * Restrição fica visível fora da aba Perfil de propósito: quem monta treino
 * precisa dela sem trocar de aba, senão vira risco de prescrição.
 */
function contextFields(athlete: Athlete): UserInfoField[] {
  const weight =
    athlete.bodyweightKg == null
      ? "—"
      : `${athlete.bodyweightKg} ${athlete.unitSystem}`;

  return [
    { label: "Objetivo", value: GOAL_LABEL[athlete.goal] },
    { label: "Nível", value: LEVEL_LABEL[athlete.experienceLevel] },
    {
      label: "Peso atual",
      value: <span className="tabular-nums">{weight}</span>,
    },
    { label: "E-mail", value: athlete.email },
    {
      label: "Restrições",
      wide: true,
      value:
        athlete.restrictions.length > 0 ? (
          athlete.restrictions.join(", ")
        ) : (
          <span className="text-gray-400 dark:text-gray-500">
            Sem restrições registradas
          </span>
        ),
    },
  ];
}

interface StudentProfileScreenProps {
  athleteId: string;
}

export function StudentProfileScreen({ athleteId }: StudentProfileScreenProps) {
  const {
    data: athlete,
    isLoading,
    isError,
    error,
    refetch,
  } = useAthlete(athleteId);
  const notFound = error instanceof ApiError && error.status === 404;

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-[70rem] space-y-5">
        <div className="flex items-center gap-3">
          <div className="size-11 shrink-0 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-4 w-40 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
            <div className="h-5 w-24 animate-pulse rounded-full bg-gray-100 dark:bg-gray-800" />
          </div>
        </div>
        <div className="h-11 w-full animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
        <p role="status" aria-live="polite" className="sr-only">
          Carregando aluno…
        </p>
      </div>
    );
  }

  if (notFound) {
    return (
      <Card className="mx-auto w-full max-w-[70rem] p-10 text-center">
        <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
          Aluno não encontrado
        </p>
        <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
          Esse aluno não existe ou não pertence a você.
        </p>
        <Link
          href="/students"
          className="btn-primary mt-4 inline-flex px-4 py-2.5 text-theme-sm"
        >
          Voltar para alunos
        </Link>
      </Card>
    );
  }

  if (isError || !athlete) {
    return (
      <Card
        variant="alert"
        role="alert"
        className="mx-auto w-full max-w-[70rem] p-6 text-center"
      >
        <p className="text-theme-sm text-error-600 dark:text-error-400">
          Não foi possível carregar este aluno.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="btn-primary mt-3 px-4 py-2 text-theme-sm"
        >
          Tentar de novo
        </button>
      </Card>
    );
  }

  return <StudentProfileContent athlete={athlete} />;
}

interface StudentProfileContentProps {
  athlete: Athlete;
}

function StudentProfileContent({ athlete }: StudentProfileContentProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useActiveTab(
    athlete.id,
    TAB_IDS,
    "treinos",
  );
  const focusSessionId = useSearchParams().get("session");
  const profileForm = useStudentProfileForm(athlete);
  const [removeTarget, setRemoveTarget] = useState<Athlete | null>(null);

  function handleTabChange(id: string) {
    if (isTabId(id)) setActiveTab(id);
  }

  return (
    <div className="mx-auto w-full max-w-[70rem] space-y-5">
      <StudentProfileHeader athlete={athlete} />

      <div className="space-y-5 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6 lg:space-y-0">
        <UserInfoCard
          title="Contexto do aluno"
          fields={contextFields(athlete)}
          onEdit={() => setActiveTab("perfil")}
          className="lg:order-2 lg:w-80 lg:shrink-0"
        />

        <div className="min-w-0 space-y-5 lg:order-1">
          <TabList
            idPrefix={ID_PREFIX}
            label="Seções do aluno"
            tabs={TABS}
            activeId={activeTab}
            onChange={handleTabChange}
          />

          {activeTab === "treinos" && (
            <TabPanel idPrefix={ID_PREFIX} id="treinos" className="space-y-6">
              <CurrentPlanCard
                athleteId={athlete.id}
                athleteName={athlete.displayName}
              />
              <ConsistencyGridCard athleteId={athlete.id} />
              <LoadEvolutionCard athleteId={athlete.id} />
              <WorkoutSessionsCard
                athleteId={athlete.id}
                focusSessionId={focusSessionId}
              />
            </TabPanel>
          )}

          {activeTab === "dieta" && (
            <TabPanel idPrefix={ID_PREFIX} id="dieta">
              <CurrentDietCard
                athleteId={athlete.id}
                athleteName={athlete.displayName}
              />
            </TabPanel>
          )}

          {activeTab === "medidas" && (
            <TabPanel idPrefix={ID_PREFIX} id="medidas">
              <MeasurementsCard
                athleteId={athlete.id}
                athleteName={athlete.displayName}
              />
            </TabPanel>
          )}

          {activeTab === "perfil" && (
            <TabPanel idPrefix={ID_PREFIX} id="perfil" className="space-y-6">
              <StudentProfileForm form={profileForm} />

              <Card className="p-5">
                <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                  Conta
                </h2>
                <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
                  Remover o aluno encerra o acompanhamento e o acesso dele ao
                  app. Essa ação não pode ser desfeita.
                </p>
                <button
                  type="button"
                  onClick={() => setRemoveTarget(athlete)}
                  className="mt-3 min-h-11 rounded-lg border border-error-300 px-4 text-theme-sm font-medium text-error-600 transition-colors hover:bg-error-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:border-error-500/40 dark:text-error-400 dark:hover:bg-error-500/10"
                >
                  Remover aluno
                </button>
              </Card>

              <RemoveAthleteModal
                athlete={removeTarget}
                onClose={() => setRemoveTarget(null)}
                onRemoved={() => router.push("/students")}
              />
            </TabPanel>
          )}
        </div>
      </div>
    </div>
  );
}
