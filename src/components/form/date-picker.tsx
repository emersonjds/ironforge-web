"use client";

import flatpickr from "flatpickr";
import type { Instance } from "flatpickr/dist/types/instance";
import { useEffect, useRef } from "react";
import "flatpickr/dist/flatpickr.css";
import { Portuguese } from "flatpickr/dist/l10n/pt.js";
import { CalenderIcon } from "../../icons";
import Label from "./Label";

interface DatePickerProps {
  id: string;
  /** Data no formato ISO `YYYY-MM-DD`, ou vazio. */
  value: string;
  onChange: (isoDate: string) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  minDate?: string;
  error?: string;
}

/**
 * Lida em partes locais, nunca por `toISOString()`: o calendário devolve meia-noite
 * no fuso do usuário, e converter para UTC joga a data para o dia anterior em todo
 * o Brasil.
 */
function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

function fromIsoDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);

  return new Date(year, month - 1, day);
}

export default function DatePicker({
  id,
  value,
  onChange,
  label,
  placeholder,
  disabled,
  required,
  minDate,
  error,
}: DatePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const instanceRef = useRef<Instance | null>(null);
  const onChangeRef = useRef(onChange);
  const initialValueRef = useRef(value);
  const errorId = `${id}-error`;

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!inputRef.current) return;

    // O usuário lê e digita d/m/Y; o valor que sai daqui é sempre ISO, que é o
    // que os formulários e a API esperam.
    const instance = flatpickr(inputRef.current, {
      // Sem `static`, o calendário flutua sobre o modal em vez de ser recortado
      // pelo corpo rolável dele. `disableMobile` evita que o flatpickr troque a si
      // mesmo pelo seletor nativo e deixe dois campos na tela no celular.
      disableMobile: true,
      monthSelectorType: "static",
      locale: Portuguese,
      dateFormat: "d/m/Y",
      allowInput: true,
      defaultDate: initialValueRef.current
        ? fromIsoDate(initialValueRef.current)
        : undefined,
      onChange: (dates) =>
        onChangeRef.current(dates[0] ? toIsoDate(dates[0]) : ""),
    });
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      instanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = instanceRef.current;
    if (!instance) return;

    const current = instance.selectedDates[0];
    if (value === (current ? toIsoDate(current) : "")) return;

    if (value) {
      instance.setDate(fromIsoDate(value), false);
    } else {
      instance.clear(false);
    }
  }, [value]);

  useEffect(() => {
    instanceRef.current?.set(
      "minDate",
      minDate ? fromIsoDate(minDate) : undefined,
    );
  }, [minDate]);

  return (
    <div>
      {label && <Label htmlFor={id}>{label}</Label>}

      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-base shadow-theme-xs sm:text-sm placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/20 dark:border-gray-700 dark:focus:border-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
        />

        <span className="absolute text-gray-500 -translate-y-1/2 pointer-events-none right-3 top-1/2 dark:text-gray-400">
          <CalenderIcon className="size-6" />
        </span>
      </div>

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 text-theme-xs text-error-500"
        >
          {error}
        </p>
      )}
    </div>
  );
}
