"use client";

import { useEffect, useId, useRef, useState } from "react";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { Modal } from "@/components/ui/modal";
import { ApiError } from "@/shared/lib/api/client";
import { isPhone } from "@/shared/lib/phone";
import { InlineError } from "@/shared/ui/inline-error";
import { useToast } from "@/shared/ui/toast";
import { useDeleteInvite } from "../api/use-delete-invite";
import { useInviteAthlete } from "../api/use-invite-athlete";
import { useInvites } from "../api/use-invites";

interface InviteAthleteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PHONE_ERROR = "Confira o número com DDD.";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatExpiry(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function InviteAthleteModal({
  isOpen,
  onClose,
}: InviteAthleteModalProps) {
  const emailId = useId();
  const emailErrorId = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneId = useId();
  const phoneHintId = useId();
  const phoneErrorId = useId();
  const phoneRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const toast = useToast();
  const mutation = useInviteAthlete();
  const invitation = mutation.data;

  const { data: invites, isLoading: isLoadingInvites } = useInvites(isOpen);
  const deleteInvite = useDeleteInvite();

  // Reseta o estado ao fechar (sem timers pendentes — o fechamento é sempre do usuário).
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset only when the modal closes
  useEffect(() => {
    if (!isOpen) {
      setEmail("");
      setEmailError(null);
      setPhone("");
      setPhoneError(null);
      setCopied(false);
      mutation.reset();
    }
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
    const trimmedPhone = phone.trim();
    if (trimmedPhone !== "" && !isPhone(trimmedPhone)) {
      setPhoneError(PHONE_ERROR);
      phoneRef.current?.focus();
      return;
    }
    setPhoneError(null);
    const recipient = email.trim() === "" ? undefined : email.trim();

    mutation.mutate(
      {
        email: recipient,
        phone: trimmedPhone === "" ? undefined : trimmedPhone,
      },
      {
        onSuccess: () =>
          toast.success(recipient ? "Convite enviado." : "Convite criado."),
      },
    );
  }

  function handleRevoke(id: string) {
    setRevokingId(id);
    deleteInvite.mutate(id, {
      onSuccess: () => toast.success("Convite revogado."),
      onError: () =>
        toast.error("Não foi possível revogar o convite. Tente novamente."),
      onSettled: () => setRevokingId(null),
    });
  }

  function inviteAnother() {
    setEmail("");
    setEmailError(null);
    setPhone("");
    setPhoneError(null);
    setCopied(false);
    mutation.reset();
  }

  const isPending = mutation.isPending;
  const isConflict =
    mutation.error instanceof ApiError && mutation.error.status === 409;
  const isInvalidPhone =
    mutation.error instanceof ApiError && mutation.error.status === 422;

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
                  ? `Convite criado para ${invitation.email}.`
                  : "Convite criado. Compartilhe o link abaixo com o aluno."}
              </p>
            </div>

            <div>
              <p className="mb-2 text-theme-sm font-medium text-gray-700 dark:text-gray-300">
                Link de convite
              </p>
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <Input
                    type="text"
                    readOnly
                    value={invitation.deepLink}
                    aria-label="Link de convite para copiar"
                    className="select-all"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyLink(invitation.deepLink)}
                  aria-label={
                    copied ? "Link copiado" : "Copiar link de convite"
                  }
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
              Geramos um link de convite para o app. Opcionalmente, envie por
              e-mail — o aluno entra como{" "}
              <span className="font-medium text-gray-700 dark:text-gray-300">
                pendente
              </span>{" "}
              até aceitar.
            </p>

            <div className="mb-6">
              <Label htmlFor={emailId}>
                E-mail{" "}
                <span className="font-normal text-gray-400 dark:text-gray-500">
                  (opcional)
                </span>
              </Label>
              <Input
                id={emailId}
                type="email"
                name="email"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                placeholder="aluno@exemplo.com"
                error={emailError !== null}
                aria-describedby={emailError ? emailErrorId : undefined}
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

            <div className="mb-6">
              <Label htmlFor={phoneId}>
                WhatsApp do aluno{" "}
                <span className="font-normal text-gray-400 dark:text-gray-500">
                  (opcional)
                </span>
              </Label>
              <Input
                id={phoneId}
                ref={phoneRef}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                name="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 98765-4321"
                error={phoneError !== null}
                aria-describedby={
                  phoneError ? `${phoneHintId} ${phoneErrorId}` : phoneHintId
                }
              />
              <p
                id={phoneHintId}
                className="mt-1.5 text-theme-xs text-gray-500 dark:text-gray-400"
              >
                Usado para falar com o aluno pelo WhatsApp e, depois, para
                lembrar da mensalidade.
              </p>
              {phoneError && (
                <p
                  id={phoneErrorId}
                  role="alert"
                  className="mt-1.5 text-theme-xs text-error-600 dark:text-error-400"
                >
                  {phoneError}
                </p>
              )}
            </div>

            {mutation.isError && (
              <InlineError>
                {isConflict
                  ? "Já existe um convite pendente para este e-mail."
                  : isInvalidPhone
                    ? PHONE_ERROR
                    : "Não foi possível criar o convite. Tente novamente."}
              </InlineError>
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

        {!invitation && (
          <div className="mt-8 border-t border-gray-100 pt-5 dark:border-gray-800">
            <h3 className="mb-3 text-theme-xs font-semibold text-gray-700 dark:text-gray-300">
              Convites pendentes
            </h3>
            {isLoadingInvites ? (
              <p className="text-theme-xs text-gray-400">Carregando…</p>
            ) : invites && invites.length > 0 ? (
              <ul className="space-y-2">
                {invites.map((inv) => (
                  <li
                    key={inv.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 px-3 py-2 dark:border-gray-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-theme-xs font-medium text-gray-700 dark:text-gray-300">
                        {inv.email ?? "Convite por link"}
                      </p>
                      <p className="text-theme-xs text-gray-400">
                        Expira em {formatExpiry(inv.expiresAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRevoke(inv.id)}
                      disabled={revokingId === inv.id}
                      className="min-h-11 shrink-0 px-2 text-theme-xs font-medium text-error-600 hover:underline disabled:opacity-50 dark:text-error-400"
                    >
                      {revokingId === inv.id ? "Revogando…" : "Revogar"}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-theme-xs text-gray-400">
                Nenhum convite pendente.
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
