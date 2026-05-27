"use client";

import { useState } from "react";

export function CoachPageEditor() {
  const [name, setName] = useState("Emerson Coach");
  const [cref, setCref] = useState("012345-G/SP");
  const [specialty, setSpecialty] = useState("Hipertrofia & Força");
  const [bio, setBio] = useState(
    "Treino musculação há 10 anos. Foco em progressão de carga consistente e técnica segura. Acompanhamento próximo, sem enrolação.",
  );

  const field = "w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-theme-sm text-gray-800 focus:border-brand-500 focus:outline-hidden dark:border-gray-800 dark:bg-gray-900 dark:text-white/90";
  const label = "text-theme-sm font-medium text-gray-700 dark:text-gray-200";

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title-sm font-semibold text-gray-800 dark:text-white/90">Página pública</h1>
          <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
            Sua vitrine em <code className="text-brand-500">/p/seu-slug</code> — o aluno paga por um humano.
          </p>
        </div>
        <button type="button" className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white hover:bg-brand-600">
          Publicar
        </button>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
          <h2 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">Editar</h2>
          <div>
            <label htmlFor="cp-name" className={label}>Nome</label>
            <input id="cp-name" value={name} onChange={(e) => setName(e.target.value)} className={`mt-1 ${field}`} />
          </div>
          <div>
            <label htmlFor="cp-cref" className={label}>CREF</label>
            <input id="cp-cref" value={cref} onChange={(e) => setCref(e.target.value)} className={`mt-1 ${field}`} />
          </div>
          <div>
            <label htmlFor="cp-spec" className={label}>Especialidade</label>
            <input id="cp-spec" value={specialty} onChange={(e) => setSpecialty(e.target.value)} className={`mt-1 ${field}`} />
          </div>
          <div>
            <label htmlFor="cp-bio" className={label}>Bio</label>
            <textarea id="cp-bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} className={`mt-1 ${field}`} />
          </div>
        </section>

        <section aria-label="Pré-visualização" className="rounded-2xl border border-gray-200 bg-gray-50 p-6 dark:border-gray-800 dark:bg-white/[0.02]">
          <p className="mb-4 text-theme-xs font-medium uppercase tracking-wide text-gray-400">Pré-visualização</p>
          <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-4">
              <div className="flex size-16 items-center justify-center rounded-full bg-brand-500 text-title-sm font-bold text-white">
                {name.trim().charAt(0) || "?"}
              </div>
              <div>
                <h3 className="text-title-sm font-bold text-gray-800 dark:text-white/90">{name || "Seu nome"}</h3>
                <p className="text-theme-sm text-brand-500">{specialty || "Especialidade"}</p>
                <p className="text-theme-xs text-gray-400">CREF {cref || "—"}</p>
              </div>
            </div>
            <p className="mt-4 text-theme-sm leading-relaxed text-gray-600 dark:text-gray-300">{bio || "Sua bio aparece aqui."}</p>
            <button type="button" className="mt-5 w-full rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white">
              Treinar com {name.split(" ")[0] || "—"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
