"use client";

import { type FormEvent, useId, useState } from "react";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import type { DietTemplate } from "@/entities/diet";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useCreateDietTemplate } from "../api/use-create-diet-template";
import { useUpdateDietTemplate } from "../api/use-update-diet-template";

const CONTENT_MAX = 20000;

interface DietTemplateFormModalProps {
  editing: DietTemplate | null;
  onClose: () => void;
}

export function DietTemplateFormModal({
  editing,
  onClose,
}: DietTemplateFormModalProps) {
  const headingId = useId();
  const nameId = useId();
  const contentId = useId();

  const [name, setName] = useState(editing?.name ?? "");
  const [content, setContent] = useState(editing?.content ?? "");

  const create = useCreateDietTemplate();
  const update = useUpdateDietTemplate();
  const mutation = editing ? update : create;
  const toast = useToast();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return;

    if (editing) {
      update.mutate(
        { id: editing.id, input: { name: name.trim(), content } },
        {
          onSuccess: () => {
            toast.success("Ficha atualizada.");
            onClose();
          },
        },
      );
    } else {
      create.mutate(
        { name: name.trim(), content },
        {
          onSuccess: () => {
            toast.success("Ficha criada.");
            onClose();
          },
        },
      );
    }
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      ariaLabelledBy={headingId}
      className="max-w-lg mx-4"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="border-b border-gray-200 px-6 py-4 pr-14 dark:border-gray-800">
          <h2
            id={headingId}
            className="text-theme-sm font-semibold text-gray-800 dark:text-white/90"
          >
            {editing ? "Editar ficha de dieta" : "Nova ficha de dieta"}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            <div>
              <Label htmlFor={nameId}>Nome da ficha</Label>
              <Input
                id={nameId}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                placeholder="Ex.: Cutting — 2500 kcal"
                disabled={mutation.isPending}
              />
            </div>

            <div>
              <Label htmlFor={contentId}>Dieta</Label>
              <TextArea
                id={contentId}
                value={content}
                onChange={(value) => setContent(value.slice(0, CONTENT_MAX))}
                rows={12}
                maxLength={CONTENT_MAX}
                placeholder={"Café da manhã: ...\nAlmoço: ...\nJantar: ..."}
                disabled={mutation.isPending}
              />
              <p className="mt-1 text-right text-theme-xs text-gray-400">
                {content.length}/{CONTENT_MAX}
              </p>
            </div>

            {mutation.isError && (
              <InlineError>
                Não foi possível salvar. Tente novamente.
              </InlineError>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-800">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={mutation.isPending || name.trim().length < 2}
              aria-busy={mutation.isPending}
            >
              {mutation.isPending ? "Salvando…" : "Salvar"}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
