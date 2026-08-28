"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCoachProfile } from "../api/use-coach-profile";
import { useUpdateCoachProfile } from "../api/use-update-coach-profile";
import { Card } from "@/shared/ui/card";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { SpecialtySchema, SPECIALTY_OPTIONS, SPECIALTY_LABELS } from "@/entities/coach-profile";

const FormSchema = z.object({
  displayName: z.string().min(1, "Informe o nome"),
  slug: z.string().min(1, "Informe o endereço da sua vitrine"),
  cref: z.string(),
  specialties: z.array(SpecialtySchema),
  bio: z.string().max(500, "Máx. 500 caracteres"),
});
type FormValues = z.infer<typeof FormSchema>;

export function CoachProfileScreen() {
  const { data, isLoading, isError, refetch } = useCoachProfile();
  const update = useUpdateCoachProfile();
  const toast = useToast();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { displayName: "", slug: "", cref: "", specialties: [], bio: "" },
  });

  useEffect(() => {
    if (data) {
      reset({
        displayName: data.displayName,
        slug: data.slug,
        cref: data.cref ?? "",
        specialties: data.specialties,
        bio: data.bio ?? "",
      });
    }
  }, [data, reset]);

  const onSubmit = (values: FormValues) => {
    setErrorMessage(null);
    update.mutate(
      {
        displayName: values.displayName,
        slug: values.slug,
        cref: values.cref || null,
        specialties: values.specialties,
        bio: values.bio || null,
        maxAthletes: data?.maxAthletes ?? null,
      },
      {
        onSuccess: () => toast.success("Perfil atualizado."),
        onError: () => setErrorMessage("Não foi possível salvar o perfil. Tente novamente."),
      },
    );
  };

  const name = useWatch({ control, name: "displayName" });
  const specialties = useWatch({ control, name: "specialties" });
  const bio = useWatch({ control, name: "bio" });
  const cref = useWatch({ control, name: "cref" });
  const slug = useWatch({ control, name: "slug" });

  const toggleSpecialty = (value: (typeof SPECIALTY_OPTIONS)[number][0], checked: boolean) => {
    const current = specialties ?? [];
    setValue(
      "specialties",
      checked ? [...current, value] : current.filter((s) => s !== value),
      { shouldDirty: true },
    );
  };

  const field =
    "w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-theme-sm text-gray-800 shadow-theme-xs focus:border-brand-500 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-stroke-dark dark:bg-gray-900 dark:text-white/90";
  const label = "text-theme-sm font-medium text-gray-700 dark:text-gray-200";

  if (isError) {
    return (
      <Card variant="alert" role="alert" className="p-6 text-center">
        <p className="text-theme-sm text-error-600 dark:text-error-400">
          Não foi possível carregar seu perfil.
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

  if (isLoading || !data) {
    return (
      <p role="status" className="text-theme-sm text-gray-400">
        Carregando perfil…
      </p>
    );
  }

  const specialtyLabels = (specialties ?? []).map((s) => SPECIALTY_LABELS[s]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Perfil</h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Seus dados profissionais e o que o aluno vê antes de treinar com você.
          </p>
          <p className="mt-1 text-theme-xs font-medium text-gray-400">
            {data.activeAthleteCount} {data.activeAthleteCount === 1 ? "aluno ativo" : "alunos ativos"}
          </p>
        </div>
        <button
          type="submit"
          disabled={update.isPending || !isDirty}
          className="btn-primary px-4 py-2.5 text-theme-sm"
        >
          {update.isPending ? "Salvando…" : "Salvar"}
        </button>
      </header>

      {errorMessage && <InlineError>{errorMessage}</InlineError>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card as="section" className="space-y-4 p-6">
          <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            Seus dados
          </h2>
          <div>
            <label htmlFor="cp-name" className={label}>
              Nome
            </label>
            <input
              id="cp-name"
              aria-invalid={errors.displayName ? true : undefined}
              aria-describedby={errors.displayName ? "cp-name-error" : undefined}
              {...register("displayName")}
              className={`mt-1 ${field}`}
            />
            {errors.displayName ? (
              <p id="cp-name-error" className="mt-1 text-theme-xs text-error-500">
                {errors.displayName.message}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="cp-cref" className={label}>
              CREF
            </label>
            <input id="cp-cref" {...register("cref")} className={`mt-1 ${field}`} />
          </div>
          <fieldset>
            <legend className={label}>Especialidades</legend>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SPECIALTY_OPTIONS.map(([value, text]) => (
                <label
                  key={value}
                  htmlFor={`cp-spec-${value}`}
                  className="flex items-center gap-2 text-theme-sm text-gray-700 dark:text-gray-200"
                >
                  <input
                    id={`cp-spec-${value}`}
                    type="checkbox"
                    checked={(specialties ?? []).includes(value)}
                    onChange={(e) => toggleSpecialty(value, e.target.checked)}
                    className="size-4 rounded border-gray-300 text-brand-500 focus:ring-3 focus:ring-brand-500/10 dark:border-stroke-dark"
                  />
                  {text}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="cp-slug" className={label}>
              Endereço da sua vitrine
            </label>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-theme-sm text-gray-400">/p/</span>
              <input
                id="cp-slug"
                aria-invalid={errors.slug ? true : undefined}
                aria-describedby={errors.slug ? "cp-slug-error" : undefined}
                {...register("slug")}
                className={field}
              />
            </div>
            {errors.slug ? (
              <p id="cp-slug-error" className="mt-1 text-theme-xs text-error-500">
                {errors.slug.message}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="cp-bio" className={label}>
              Bio
            </label>
            <textarea
              id="cp-bio"
              rows={4}
              aria-invalid={errors.bio ? true : undefined}
              aria-describedby={errors.bio ? "cp-bio-error" : undefined}
              {...register("bio")}
              className={`mt-1 ${field}`}
            />
            {errors.bio ? (
              <p id="cp-bio-error" className="mt-1 text-theme-xs text-error-500">
                {errors.bio.message}
              </p>
            ) : null}
          </div>
        </Card>

        <section
          aria-label="Como o aluno vê você"
          className="rounded-2xl border border-gray-200 bg-gray-50 p-6 dark:border-stroke-dark dark:bg-gray-800"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-theme-xs font-medium uppercase tracking-wide text-gray-400">
              Como o aluno vê você
            </p>
            <a
              href={`/p/${slug || ""}`}
              target="_blank"
              rel="noreferrer"
              className="text-theme-xs font-medium text-brand-500 hover:underline dark:text-brand-accent"
            >
              Abrir vitrine
            </a>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-stroke-dark dark:bg-gray-900">
            <div className="flex items-center gap-4">
              <div className="flex size-16 items-center justify-center rounded-full bg-brand-500 text-title-sm font-bold text-white dark:bg-brand-on-dark dark:text-brand-on-dark-text">
                {(name ?? "").trim().charAt(0) || "?"}
              </div>
              <div>
                <h3 className="text-title-sm font-bold text-gray-800 dark:text-white/90">
                  {name || "Seu nome"}
                </h3>
                <p className="text-theme-sm text-brand-500 dark:text-brand-accent">
                  {specialtyLabels.length > 0 ? specialtyLabels.join(", ") : "Especialidade"}
                </p>
                <p className="text-theme-xs text-gray-400">CREF {cref || "—"}</p>
              </div>
            </div>
            <p className="mt-4 text-theme-sm leading-relaxed text-gray-600 dark:text-gray-300">
              {bio || "Sua bio aparece aqui."}
            </p>
            <button type="button" disabled className="btn-primary mt-5 w-full px-4 py-2.5 text-theme-sm">
              Treinar com {(name || "—").split(" ")[0]}
            </button>
          </div>
        </section>
      </div>
    </form>
  );
}
