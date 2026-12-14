"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useAssignDiet } from "../api/use-assign-diet";
import { useDietTemplates } from "../api/use-diet-templates";

interface SwitchDietModalProps {
  athleteId: string;
  athleteName: string;
  hasCurrentDiet: boolean;
  onClose: () => void;
}

export function SwitchDietModal({
  athleteId,
  athleteName,
  hasCurrentDiet,
  onClose,
}: SwitchDietModalProps) {
  const headingId = useId();
  const qc = useQueryClient();
  const toast = useToast();

  const [templateId, setTemplateId] = useState("");

  const { data: templatesData, isLoading: templatesLoading } =
    useDietTemplates();
  const templates = templatesData?.items ?? [];

  const mutation = useAssignDiet(templateId);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!templateId) return;
    mutation.mutate(
      { athleteId },
      {
        onSuccess: () => {
          void qc.invalidateQueries({
            queryKey: ["coach", "athlete-diet", athleteId],
          });
          toast.success(hasCurrentDiet ? "Dieta trocada." : "Dieta atribuída.");
          onClose();
        },
      },
    );
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      className="max-w-md mx-4"
      ariaLabelledBy={headingId}
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="border-b border-gray-200 px-6 py-4 pr-14 dark:border-gray-800">
          <h2
            id={headingId}
            className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
          >
            {hasCurrentDiet ? "Trocar dieta" : "Atribuir dieta"}
          </h2>
          <p className="mt-0.5 max-w-xs truncate text-theme-xs text-gray-500 dark:text-gray-400">
            {athleteName}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {hasCurrentDiet && (
              <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                A dieta atual será substituída ao confirmar. A cópia anterior
                não é apagada — só deixa de ser a vigente.
              </p>
            )}

            <div>
              <Label htmlFor="switch-diet-template">Ficha de dieta</Label>
              <Select
                id="switch-diet-template"
                value={templateId}
                onChange={setTemplateId}
                disabled={templatesLoading}
                placeholder={
                  templatesLoading
                    ? "Carregando fichas…"
                    : "Selecione uma ficha"
                }
                options={templates.map((t) => ({ value: t.id, label: t.name }))}
              />
              {!templatesLoading && templates.length === 0 && (
                <p className="mt-1 text-theme-xs text-gray-500 dark:text-gray-400">
                  Nenhuma ficha de dieta cadastrada ainda.
                </p>
              )}
            </div>

            {mutation.isError && (
              <InlineError>
                Não foi possível salvar. Tente novamente.
              </InlineError>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-800">
            <Button type="button" size="sm" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={mutation.isPending || !templateId}
            >
              {mutation.isPending
                ? "Salvando…"
                : hasCurrentDiet
                  ? "Trocar dieta"
                  : "Atribuir dieta"}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
