"use client";
import type { ReactNode } from "react";
import { PencilIcon } from "@/icons";
import { Card } from "@/shared/ui/card";

export interface UserInfoField {
  label: string;
  value: ReactNode;
  /** Ocupa a linha inteira da grade — para texto longo, como restrições. */
  wide?: boolean;
}

interface UserInfoCardProps {
  title: string;
  fields: UserInfoField[];
  onEdit?: () => void;
  editLabel?: string;
  className?: string;
}

export default function UserInfoCard({
  title,
  fields,
  onEdit,
  editLabel = "Editar",
  className,
}: UserInfoCardProps) {
  return (
    <Card
      as="aside"
      aria-label={title}
      className={`p-5 lg:p-6 ${className ?? ""}`}
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="mb-4 text-theme-sm font-semibold text-gray-800 dark:text-white/90 lg:mb-6">
            {title}
          </h2>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-7">
            {fields.map((field) => (
              <div
                key={field.label}
                className={field.wide ? "sm:col-span-2" : undefined}
              >
                <dt className="mb-2 text-theme-xs leading-normal text-gray-500 dark:text-gray-400">
                  {field.label}
                </dt>
                <dd className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
                  {field.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {onEdit ? (
          <button
            type="button"
            onClick={onEdit}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-4 text-theme-sm font-medium text-gray-700 shadow-theme-xs transition-colors hover:bg-gray-50 hover:text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.03] dark:hover:text-gray-200 lg:inline-flex lg:w-auto"
          >
            <PencilIcon className="size-4 fill-current" />
            {editLabel}
          </button>
        ) : null}
      </div>
    </Card>
  );
}
