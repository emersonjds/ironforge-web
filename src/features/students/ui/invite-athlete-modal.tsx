"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { useInviteAthlete } from "../api/use-invite-athlete";

interface InviteAthleteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function InviteAthleteModal({ isOpen, onClose }: InviteAthleteModalProps) {
  const emailId = useId();
  const emailErrorId = useId();
  const emailRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const mutation = useInviteAthlete();
  const invitation = mutation.data;

  // Reseta o estado ao fechar (sem timers pendentes — o fechamento é sempre do usuário).
  useEffect(() => {
    if (!isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEmail("");
      setEmailError(null);
      setCopied(false);
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  function validateEmail(value: string): string | null {
    if (value.trim() === "") return null; // e-mail é opcional (convite por link puro)
    return EMAIL_RE.test(value.trim()) ? null : "E-mail inválido";
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    if (emailError) setEmailError(validateEmail(value));
  }

  async function handleCopyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback silencioso — o input é selecionável (select-all)
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const error = validateEmail(email);
    if (error) {
      setEmailError(error);
      emailRef.current?.focus();
      return;
    }
    mutation.mutate({ email: email.trim() === "" ? null : email.trim() });
  }

  function inviteAnother() {
    setEmail("");
    setEmailError(null);
    setCopied(false);
    mutation.reset();
  }

  const isPending = mutation.isPending;

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-md mx-4">
      <div className="px-6 py-8 sm:px-8">
        <h2 className="mb-6 text-title-sm font-semibold text-gray-800 dark:text-white/90">
          Convidar aluno
        </h2>

        {invitation ? (
          <div className="space-y-5">
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-success-200 bg-success-50 p-4 text-center dark:border-success-500/30 dark:bg-success-500/10"
            >
              <p className="text-theme-sm font-medium text-success-700 dark:text-success-400">
                {invitation.email
                  ? `Convite enviado para ${invitation.email}. O aluno aparece como pendente na lista.`
                  : "Convite criado. O aluno aparece como pendente na lista ao aceitar."}
              </p>
            </div>

            <div>
              <p className="mb-2 text-theme-sm font-medium text-gray-700 dark:text-gray-300">
                Link de convite
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  readOnly
                  value={invitation.inviteUrl}
                  aria-label="Link de convite para copiar"
                  className="min-w-0 flex-1 select-all rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-theme-sm text-gray-600 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
                />
                <button
                  type="button"
                  onClick={() => handleCopyLink(invitation.inviteUrl)}
                  aria-label={copied ? "Link copiado" : "Copiar link de convite"}
                  className="shrink-0 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-theme-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  {copied ? "Copiado!" : "Copiar"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={inviteAnother}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-theme-sm font-medium text-brand-500 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
              >
                Convidar outro
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white transition-colors hover:bg-brand-600"
              >
                Concluir
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <p className="mb-6 text-theme-sm text-gray-500 dark:text-gray-400">
              Geramos um link de convite para o app. Opcionalmente, envie por e-mail —
              o aluno entra como <span className="font-medium text-gray-700 dark:text-gray-300">pendente</span> até aceitar.
            </p>

            <div className="mb-6">
              <label
                htmlFor={emailId}
                className="mb-1.5 block text-theme-sm font-medium text-gray-700 dark:text-gray-300"
              >
                E-mail{" "}
                <span className="font-normal text-gray-400 dark:text-gray-500">(opcional)</span>
              </label>
              <input
                ref={emailRef}
                id={emailId}
                type="email"
                name="email"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                placeholder="aluno@exemplo.com"
                autoComplete="email"
                aria-invalid={emailError !== null}
                aria-describedby={emailError ? emailErrorId : undefined}
                className={[
                  "w-full rounded-lg border px-3 py-2.5 text-theme-sm text-gray-800 placeholder:text-gray-400",
                  "focus:outline-none focus:ring-2 focus:ring-brand-500/30",
                  "dark:text-white/90 dark:placeholder:text-gray-500",
                  emailError
                    ? "border-error-400 bg-error-50 dark:border-error-500 dark:bg-error-500/10"
                    : "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800",
                ].join(" ")}
              />
              {emailError && (
                <p
                  id={emailErrorId}
                  role="alert"
                  className="mt-1.5 text-theme-xs text-error-600 dark:text-error-400"
                >
                  {emailError}
                </p>
              )}
            </div>

            {mutation.isError && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-error-200 bg-error-50 px-3 py-2.5 text-theme-sm text-error-600 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400"
              >
                Não foi possível criar o convite. Tente novamente.
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isPending}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-theme-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white transition-colors hover:bg-brand-600 disabled:opacity-60"
              >
                {isPending ? "Gerando…" : "Gerar convite"}
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
