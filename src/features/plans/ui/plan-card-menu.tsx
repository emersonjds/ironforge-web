"use client";

import { type KeyboardEvent, useEffect, useRef, useState } from "react";

interface PlanCardMenuProps {
  templateName: string;
  onDelete: () => void;
  onDuplicate: () => void;
  isDuplicating: boolean;
}

// ponytail: sem portal — cards não vivem num container com overflow clip
// (diferente da tabela de vídeos), então posicionamento absoluto simples basta.
export function PlanCardMenu({
  templateName,
  onDelete,
  onDuplicate,
  isDuplicating,
}: PlanCardMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleClick(e: MouseEvent) {
      const target = e.target as Node;
      if (
        menuRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      )
        return;
      setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isOpen]);

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  }

  function handleDelete() {
    setIsOpen(false);
    onDelete();
  }

  return (
    <div className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Mais ações para ${templateName}`}
        className="flex size-11 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-300"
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
      {isOpen && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Ações para ${templateName}`}
          onKeyDown={handleKeyDown}
          className="absolute right-0 top-full z-10 mt-1 w-40 rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-stroke-dark dark:bg-gray-900"
        >
          <button
            type="button"
            role="menuitem"
            onClick={onDuplicate}
            disabled={isDuplicating}
            className="flex min-h-11 w-full items-center px-4 py-2 text-left text-theme-sm text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            {isDuplicating ? "Duplicando…" : "Duplicar ficha"}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={handleDelete}
            className="flex w-full px-4 py-2 text-left text-theme-sm text-error-600 hover:bg-error-50 dark:text-error-400 dark:hover:bg-error-500/10"
          >
            Excluir
          </button>
        </div>
      )}
    </div>
  );
}
