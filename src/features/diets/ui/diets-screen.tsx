"use client";

import { useState } from "react";
import Button from "@/components/ui/button/Button";
import type { DietTemplate } from "@/entities/diet";
import { PlusIcon } from "@/icons";
import { Card } from "@/shared/ui/card";
import { useDietTemplates } from "../api/use-diet-templates";
import { AssignDietModal } from "./assign-diet-modal";
import { BulkAssignDietModal } from "./bulk-assign-diet-modal";
import { DeleteDietModal, type DeleteDietTarget } from "./delete-diet-modal";
import { DietCardMenu } from "./diet-card-menu";
import { DietTemplateFormModal } from "./diet-template-form-modal";

interface AssignTarget {
  templateId: string;
  templateName: string;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("pt-BR");
}

function preview(content: string): string {
  const trimmed = content.trim();
  if (trimmed === "") return "Sem conteúdo ainda.";
  return trimmed.length > 140 ? `${trimmed.slice(0, 140)}…` : trimmed;
}

export function DietsScreen() {
  const { data, isLoading, isError, refetch } = useDietTemplates();
  const items = data?.items ?? [];

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<DietTemplate | null>(null);
  const [bulkTarget, setBulkTarget] = useState<AssignTarget | null>(null);
  const [assignTarget, setAssignTarget] = useState<AssignTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteDietTarget | null>(
    null,
  );

  function openCreate() {
    setEditing(null);
    setIsFormOpen(true);
  }

  function openEdit(template: DietTemplate) {
    setEditing(template);
    setIsFormOpen(true);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
            Dietas
          </h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Escreva uma ficha uma vez e envie para um aluno ou para uma turma
            inteira.
          </p>
        </div>
        <Button
          size="sm"
          startIcon={<PlusIcon className="size-4" />}
          className="shrink-0 whitespace-nowrap"
          onClick={openCreate}
        >
          Nova ficha
        </Button>
      </header>

      {isError ? (
        <Card variant="alert" role="alert" className="p-6 text-center">
          <p className="text-theme-sm text-error-600 dark:text-error-400">
            Não foi possível carregar suas fichas.
          </p>
          <Button size="sm" className="mt-3" onClick={() => refetch()}>
            Tentar de novo
          </Button>
        </Card>
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-40 animate-pulse rounded-2xl border border-gray-200 bg-gray-50 dark:border-stroke-dark dark:bg-gray-800"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
            Nenhuma ficha ainda
          </p>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Crie sua primeira ficha de dieta para enviar aos alunos.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((t) => (
            <Card key={t.id} as="article" className="flex h-full flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                  {t.name}
                </h2>
                <DietCardMenu
                  templateName={t.name}
                  onEdit={() => openEdit(t)}
                  onDelete={() => setDeleteTarget({ id: t.id, name: t.name })}
                />
              </div>
              <p className="mt-2 whitespace-pre-line text-theme-xs text-gray-500 dark:text-gray-400">
                {preview(t.content)}
              </p>
              <p className="mt-2 text-theme-xs text-gray-400 dark:text-gray-500">
                Atualizada em {formatDate(t.updatedAt)}
              </p>

              <div className="mt-auto space-y-2 pt-5">
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() =>
                    setBulkTarget({ templateId: t.id, templateName: t.name })
                  }
                >
                  Enviar p/ turma
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() =>
                    setAssignTarget({ templateId: t.id, templateName: t.name })
                  }
                >
                  Atribuir a um aluno
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {isFormOpen && (
        <DietTemplateFormModal
          editing={editing}
          onClose={() => setIsFormOpen(false)}
        />
      )}

      {bulkTarget && (
        <BulkAssignDietModal
          templateId={bulkTarget.templateId}
          templateName={bulkTarget.templateName}
          onClose={() => setBulkTarget(null)}
        />
      )}

      {assignTarget && (
        <AssignDietModal
          templateId={assignTarget.templateId}
          templateName={assignTarget.templateName}
          onClose={() => setAssignTarget(null)}
        />
      )}

      <DeleteDietModal
        template={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
