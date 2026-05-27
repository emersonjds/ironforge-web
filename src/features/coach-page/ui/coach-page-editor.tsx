"use client";

import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCoachProfile } from "../api/use-coach-profile";
import { useUpdateCoachProfile } from "../api/use-update-coach-profile";

const FormSchema = z.object({
  displayName: z.string().min(1, "Informe o nome"),
  slug: z.string().min(1, "Informe o slug"),
  cref: z.string(),
  specialties: z.string(),
  bio: z.string().max(500, "Máx. 500 caracteres"),
});
type FormValues = z.infer<typeof FormSchema>;

export function CoachPageEditor() {
  const { data, isLoading, isError, refetch } = useCoachProfile();
  const update = useUpdateCoachProfile();
  const { register, handleSubmit, reset, control, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { displayName: "", slug: "", cref: "", specialties: "", bio: "" },
  });

  useEffect(() => {
    if (data) {
      reset({
        displayName: data.displayName,
        slug: data.slug,
        cref: data.cref ?? "",
        specialties: data.specialties.join(", "),
        bio: data.bio ?? "",
      });
    }
  }, [data, reset]);

  const onSubmit = (values: FormValues) => {
    update.mutate({
      displayName: values.displayName,
      avatarUrl: data?.avatarUrl ?? null,
      slug: values.slug,
      cref: values.cref || null,
      specialties: values.specialties.split(",").map((s) => s.trim()).filter(Boolean),
      bio: values.bio || null,
      maxAthletes: data?.maxAthletes ?? null,
    });
  };

  // useWatch (hook) em vez de watch() — compatível com o React Compiler e
  // chamado incondicionalmente, antes de qualquer early return.
  const name = useWatch({ control, name: "displayName" });
  const specialty = useWatch({ control, name: "specialties" });
  const bio = useWatch({ control, name: "bio" });
  const cref = useWatch({ control, name: "cref" });
  const slug = useWatch({ control, name: "slug" });

  const field =
    "w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-theme-sm text-gray-800 shadow-theme-xs focus:border-brand-500 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-gray-900 dark:text-white/90";
  const label = "text-theme-sm font-medium text-gray-700 dark:text-gray-200";

  if (isError) {
    return (
      <div role="alert" className="rounded-xl border border-error-200 bg-error-50 p-6 text-center dark:border-error-500/30 dark:bg-error-500/10">
        <p className="text-theme-sm text-error-600 dark:text-error-400">Não foi possível carregar seu perfil.</p>
        <button type="button" onClick={() => refetch()} className="mt-3 rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white hover:bg-brand-600">
          Tentar de novo
        </button>
      </div>
    );
  }
  if (isLoading || !data) {
    return <p role="status" className="text-theme-sm text-gray-400">Carregando perfil…</p>;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Página pública</h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Sua vitrine em <code className="text-brand-500">/p/{slug || "seu-slug"}</code> — o aluno paga por um humano.
          </p>
        </div>
        <button type="submit" disabled={update.isPending} className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
          {update.isPending ? "Publicando…" : update.isSuccess ? "Publicado ✓" : "Publicar"}
        </button>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
          <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">Editar</h2>
          <div>
            <label htmlFor="cp-name" className={label}>Nome</label>
            <input id="cp-name" aria-invalid={errors.displayName ? true : undefined} aria-describedby={errors.displayName ? "cp-name-error" : undefined} {...register("displayName")} className={`mt-1 ${field}`} />
            {errors.displayName ? <p id="cp-name-error" className="mt-1 text-theme-xs text-error-500">{errors.displayName.message}</p> : null}
          </div>
          <div>
            <label htmlFor="cp-slug" className={label}>Slug público</label>
            <input id="cp-slug" aria-invalid={errors.slug ? true : undefined} aria-describedby={errors.slug ? "cp-slug-error" : undefined} {...register("slug")} className={`mt-1 ${field}`} />
            {errors.slug ? <p id="cp-slug-error" className="mt-1 text-theme-xs text-error-500">{errors.slug.message}</p> : null}
          </div>
          <div>
            <label htmlFor="cp-cref" className={label}>CREF</label>
            <input id="cp-cref" {...register("cref")} className={`mt-1 ${field}`} />
          </div>
          <div>
            <label htmlFor="cp-spec" className={label}>Especialidades (separadas por vírgula)</label>
            <input id="cp-spec" {...register("specialties")} className={`mt-1 ${field}`} />
          </div>
          <div>
            <label htmlFor="cp-bio" className={label}>Bio</label>
            <textarea id="cp-bio" rows={4} aria-invalid={errors.bio ? true : undefined} aria-describedby={errors.bio ? "cp-bio-error" : undefined} {...register("bio")} className={`mt-1 ${field}`} />
            {errors.bio ? <p id="cp-bio-error" className="mt-1 text-theme-xs text-error-500">{errors.bio.message}</p> : null}
          </div>
        </section>

        <section aria-label="Pré-visualização" className="rounded-2xl border border-gray-200 bg-gray-50 p-6 dark:border-gray-800 dark:bg-white/[0.02]">
          <p className="mb-4 text-theme-xs font-medium uppercase tracking-wide text-gray-400">Pré-visualização</p>
          <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-4">
              <div className="flex size-16 items-center justify-center rounded-full bg-brand-500 text-title-sm font-bold text-white">
                {(name ?? "").trim().charAt(0) || "?"}
              </div>
              <div>
                <h3 className="text-title-sm font-bold text-gray-800 dark:text-white/90">{name || "Seu nome"}</h3>
                <p className="text-theme-sm text-brand-500">{specialty || "Especialidade"}</p>
                <p className="text-theme-xs text-gray-400">CREF {cref || "—"}</p>
              </div>
            </div>
            <p className="mt-4 text-theme-sm leading-relaxed text-gray-600 dark:text-gray-300">{bio || "Sua bio aparece aqui."}</p>
            <button type="button" className="mt-5 w-full rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white">
              Treinar com {(name || "—").split(" ")[0]}
            </button>
          </div>
        </section>
      </div>
    </form>
  );
}
