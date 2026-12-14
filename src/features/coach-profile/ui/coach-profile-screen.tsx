"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import Checkbox from "@/components/form/input/Checkbox";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import {
  SPECIALTY_LABELS,
  SPECIALTY_OPTIONS,
  SpecialtySchema,
} from "@/entities/coach-profile";
import { Card } from "@/shared/ui/card";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useCoachProfile } from "../api/use-coach-profile";
import { useUpdateCoachProfile } from "../api/use-update-coach-profile";

export const CoachProfileFormSchema = z.object({
  displayName: z.string().min(1, "Informe o nome"),
  slug: z.string().min(1, "Informe o endereço da sua vitrine"),
  cref: z.string(),
  specialties: z.array(SpecialtySchema),
  bio: z.string().max(500, "Máx. 500 caracteres"),
});
type FormValues = z.infer<typeof CoachProfileFormSchema>;

export function CoachProfileScreen() {
  const { data, isLoading, isError, refetch } = useCoachProfile();
  const update = useUpdateCoachProfile();
  const toast = useToast();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const {
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(CoachProfileFormSchema),
    defaultValues: {
      displayName: "",
      slug: "",
      cref: "",
      specialties: [],
      bio: "",
    },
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
        onError: () =>
          setErrorMessage("Não foi possível salvar o perfil. Tente novamente."),
      },
    );
  };

  const name = useWatch({ control, name: "displayName" });
  const specialties = useWatch({ control, name: "specialties" });
  const bio = useWatch({ control, name: "bio" });
  const cref = useWatch({ control, name: "cref" });
  const slug = useWatch({ control, name: "slug" });

  const toggleSpecialty = (
    value: (typeof SPECIALTY_OPTIONS)[number][0],
    checked: boolean,
  ) => {
    const current = specialties ?? [];
    setValue(
      "specialties",
      checked ? [...current, value] : current.filter((s) => s !== value),
      { shouldDirty: true },
    );
  };

  if (isError) {
    return (
      <Card variant="alert" role="alert" className="p-6 text-center">
        <p className="text-theme-sm text-error-600 dark:text-error-400">
          Não foi possível carregar seu perfil.
        </p>
        <Button size="sm" className="mt-3" onClick={() => refetch()}>
          Tentar de novo
        </Button>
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
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">
            Perfil
          </h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Seus dados profissionais e o que o aluno vê antes de treinar com
            você.
          </p>
          <p className="mt-1 text-theme-xs font-medium text-gray-400">
            {data.activeAthleteCount}{" "}
            {data.activeAthleteCount === 1 ? "aluno ativo" : "alunos ativos"}
          </p>
        </div>
        <Button type="submit" size="sm" disabled={update.isPending || !isDirty}>
          {update.isPending ? "Salvando…" : "Salvar"}
        </Button>
      </header>

      {errorMessage && <InlineError>{errorMessage}</InlineError>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card as="section" className="space-y-4 p-6">
          <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
            Seus dados
          </h2>
          <div>
            <Label htmlFor="cp-name">Nome</Label>
            <Input
              id="cp-name"
              value={name}
              onChange={(e) =>
                setValue("displayName", e.target.value, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              error={!!errors.displayName}
              aria-describedby={
                errors.displayName ? "cp-name-error" : undefined
              }
            />
            {errors.displayName ? (
              <p
                id="cp-name-error"
                className="mt-1 text-theme-xs text-error-500"
              >
                {errors.displayName.message}
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="cp-cref">CREF</Label>
            <Input
              id="cp-cref"
              value={cref}
              onChange={(e) =>
                setValue("cref", e.target.value, { shouldDirty: true })
              }
            />
          </div>
          <fieldset>
            <legend className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
              Especialidades
            </legend>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SPECIALTY_OPTIONS.map(([value, text]) => (
                <Checkbox
                  key={value}
                  id={`cp-spec-${value}`}
                  label={text}
                  checked={(specialties ?? []).includes(value)}
                  onChange={(checked) => toggleSpecialty(value, checked)}
                />
              ))}
            </div>
          </fieldset>
          <div>
            <Label htmlFor="cp-slug">Endereço da sua vitrine</Label>
            <div className="flex items-center gap-2">
              <span className="text-theme-sm text-gray-400">/p/</span>
              <Input
                id="cp-slug"
                value={slug}
                onChange={(e) =>
                  setValue("slug", e.target.value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                error={!!errors.slug}
                aria-describedby={errors.slug ? "cp-slug-error" : undefined}
              />
            </div>
            {errors.slug ? (
              <p
                id="cp-slug-error"
                className="mt-1 text-theme-xs text-error-500"
              >
                {errors.slug.message}
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="cp-bio">Bio</Label>
            <TextArea
              id="cp-bio"
              rows={4}
              value={bio}
              onChange={(value) =>
                setValue("bio", value, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              error={!!errors.bio}
            />
            {errors.bio ? (
              <p
                id="cp-bio-error"
                className="mt-1 text-theme-xs text-error-500"
              >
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
                  {specialtyLabels.length > 0
                    ? specialtyLabels.join(", ")
                    : "Especialidade"}
                </p>
                <p className="text-theme-xs text-gray-400">
                  CREF {cref || "—"}
                </p>
              </div>
            </div>
            <p className="mt-4 text-theme-sm leading-relaxed text-gray-600 dark:text-gray-300">
              {bio || "Sua bio aparece aqui."}
            </p>
            <Button type="button" className="mt-5 w-full" disabled>
              Treinar com {(name || "—").split(" ")[0]}
            </Button>
          </div>
        </section>
      </div>
    </form>
  );
}
