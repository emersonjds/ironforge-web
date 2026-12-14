"use client";

import {
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import type { Video } from "@/entities/video";

const MENU_WIDTH = 208;
const VIEWPORT_MARGIN = 8;

function clampLeft(triggerRight: number): number {
  const maxLeft = window.innerWidth - MENU_WIDTH - VIEWPORT_MARGIN;
  return Math.max(
    VIEWPORT_MARGIN,
    Math.min(triggerRight - MENU_WIDTH, maxLeft),
  );
}

interface RowMenuProps {
  video: Video;
  onEdit: () => void;
  onLink: () => void;
  onDelete: () => void;
  onPreview: () => void;
}

export function RowMenu({
  video,
  onEdit,
  onLink,
  onDelete,
  onPreview,
}: RowMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isOwn = video.coachId !== null;

  function openMenu() {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPosition({ top: rect.bottom + 4, left: clampLeft(rect.right) });
    setIsOpen(true);
  }

  // Reposicionado com fixed (posição na viewport), não relativo ao Card com
  // overflow-x-auto — assim o menu nunca é recortado pelo clip do scroll do card.
  useLayoutEffect(() => {
    if (!isOpen || !menuRef.current || !triggerRef.current) return;
    const menuRect = menuRef.current.getBoundingClientRect();
    if (menuRect.bottom > window.innerHeight) {
      const triggerRect = triggerRef.current.getBoundingClientRect();
      setPosition({
        top: triggerRect.top - menuRect.height - 4,
        left: clampLeft(triggerRect.right),
      });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function close() {
      setIsOpen(false);
    }
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [isOpen]);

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

  function run(action: () => void) {
    setIsOpen(false);
    action();
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Ações para ${video.title}`}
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
      {isOpen &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={`Ações para ${video.title}`}
            onKeyDown={handleKeyDown}
            style={{
              top: position.top,
              left: position.left,
              width: MENU_WIDTH,
            }}
            className="fixed z-999999 rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-stroke-dark dark:bg-gray-900"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => run(onPreview)}
              className="flex w-full px-4 py-2 text-left text-theme-sm text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Assistir
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => run(onLink)}
              className="flex w-full px-4 py-2 text-left text-theme-sm text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Vincular a exercício
            </button>
            {isOwn && (
              <>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => run(onEdit)}
                  className="flex w-full px-4 py-2 text-left text-theme-sm text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  Editar
                </button>
                <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => run(onDelete)}
                  className="flex w-full px-4 py-2 text-left text-theme-sm text-error-600 hover:bg-error-50 dark:text-error-400 dark:hover:bg-error-500/10"
                >
                  Excluir
                </button>
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
