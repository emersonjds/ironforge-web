"use client";

import { useState } from "react";
import { Dropdown } from "@/components/ui/dropdown/Dropdown";
import { DropdownItem } from "@/components/ui/dropdown/DropdownItem";
import { PencilIcon, TrashBinIcon } from "@/icons";

interface DietCardMenuProps {
  templateName: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function DietCardMenu({
  templateName,
  onEdit,
  onDelete,
}: DietCardMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label={`Mais ações para ${templateName}`}
        title="Mais ações"
        className="dropdown-toggle flex size-11 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-300"
      >
        <svg
          aria-hidden="true"
          className="size-4"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <circle cx="10" cy="4" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="10" cy="16" r="1.5" />
        </svg>
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        className="absolute right-0 top-full z-10 mt-1 w-40 py-1"
      >
        <DropdownItem
          onItemClick={() => {
            setIsOpen(false);
            onEdit();
          }}
          baseClassName="flex w-full items-center gap-2 px-4 py-2 text-left text-theme-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/[0.03]"
        >
          <PencilIcon className="size-4" aria-hidden="true" />
          Editar
        </DropdownItem>
        <DropdownItem
          onItemClick={() => {
            setIsOpen(false);
            onDelete();
          }}
          baseClassName="flex w-full items-center gap-2 px-4 py-2 text-left text-theme-sm text-error-600 hover:bg-error-50 dark:text-error-400 dark:hover:bg-error-500/10"
        >
          <TrashBinIcon className="size-4" aria-hidden="true" />
          Excluir
        </DropdownItem>
      </Dropdown>
    </div>
  );
}
