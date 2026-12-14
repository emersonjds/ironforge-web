"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import Label from "@/components/form/Label";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { requestPasswordReset } from "@/entities/session";
import { ChevronLeftIcon } from "@/icons";

const ForgotPasswordInputSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
});
type ForgotPasswordInput = z.infer<typeof ForgotPasswordInputSchema>;

const FIELD =
  "h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800";

export default function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(ForgotPasswordInputSchema),
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setFormError(null);
    try {
      await requestPasswordReset(values.email);
      // The server answers the same way whether or not the address exists, and
      // so does this screen: saying "no such account" would hand an attacker a
      // way to discover who is registered.
      setSent(true);
    } catch {
      setFormError(
        "Não foi possível enviar agora. Tente de novo em instantes.",
      );
    }
  };

  return (
    <div className="flex flex-col flex-1 w-full lg:w-1/2">
      <div className="w-full max-w-md pt-10 mx-auto">
        <Link
          href="/signin"
          className="inline-flex items-center text-sm text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
        >
          <ChevronLeftIcon />
          Voltar para o login
        </Link>
      </div>

      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <div className="mb-5 sm:mb-8">
          <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
            Recuperar senha
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Informe o e-mail da sua conta e enviamos um link para você escolher
            uma nova senha.
          </p>
        </div>

        {sent ? (
          <div className="space-y-5">
            <Alert
              variant="success"
              title="Link a caminho"
              message="Se houver uma conta com esse e-mail, o link chega em instantes. Ele vale por 30 minutos e só pode ser usado uma vez."
            />
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Não recebeu? Confira a caixa de spam antes de pedir outro.
            </p>
            <Button className="w-full" size="sm" onClick={() => setSent(false)}>
              Pedir outro link
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="space-y-5">
              {formError ? (
                <Alert variant="error" title="Erro" message={formError} />
              ) : null}

              <div>
                <Label htmlFor="email">
                  E-mail <span className="text-error-500">*</span>
                </Label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="personal@exemplo.com"
                  className={FIELD}
                  aria-invalid={errors.email ? "true" : "false"}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  {...register("email")}
                />
                {errors.email ? (
                  <p
                    id="email-error"
                    role="alert"
                    className="mt-1.5 text-xs text-error-500"
                  >
                    {errors.email.message}
                  </p>
                ) : null}
              </div>

              <Button className="w-full" size="sm" disabled={isSubmitting}>
                {isSubmitting ? "Enviando…" : "Enviar link"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
