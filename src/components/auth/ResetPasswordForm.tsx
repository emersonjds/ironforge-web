"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import Label from "@/components/form/Label";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { resetPassword } from "@/entities/session";
import { EyeCloseIcon, EyeIcon } from "@/icons";
import { ApiError } from "@/shared/lib/api/client";

const ResetPasswordInputSchema = z
  .object({
    password: z
      .string()
      .min(8, "A senha precisa de pelo menos 8 caracteres.")
      .max(128),
    confirmation: z.string(),
  })
  .refine((data) => data.password === data.confirmation, {
    path: ["confirmation"],
    message: "As senhas não conferem.",
  });
type ResetPasswordInput = z.infer<typeof ResetPasswordInputSchema>;

const FIELD =
  "h-11 w-full rounded-lg border appearance-none px-4 py-2.5 pr-11 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800";

function messageFor(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "RESET_TOKEN_EXPIRED") {
      return "Este link expirou. Peça um novo para continuar.";
    }
    if (error.code === "INVALID_RESET_TOKEN") {
      return "Este link não vale mais — ou já foi usado, ou não é válido. Peça um novo.";
    }
  }

  return "Não foi possível redefinir agora. Tente de novo em instantes.";
}

export default function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(ResetPasswordInputSchema),
  });

  const onSubmit = async (values: ResetPasswordInput) => {
    setFormError(null);
    try {
      await resetPassword(token, values.password);
      setDone(true);
    } catch (error) {
      setFormError(messageFor(error));
    }
  };

  if (!token) {
    return (
      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <Alert
          variant="error"
          title="Link incompleto"
          message="Este endereço não traz um token de redefinição. Peça um novo link."
        />
        <Link href="/forgot-password" className="mt-5">
          <Button className="w-full" size="sm">
            Pedir novo link
          </Button>
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <Alert
          variant="success"
          title="Senha alterada"
          message="Sua senha foi redefinida e todas as sessões abertas foram encerradas. Entre novamente com a nova senha."
        />
        <Button
          className="w-full mt-5"
          size="sm"
          onClick={() => router.push("/signin")}
        >
          Ir para o login
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
      <div className="mb-5 sm:mb-8">
        <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
          Escolher nova senha
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Ao salvar, todas as sessões abertas nesta conta são encerradas.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="space-y-5">
          {formError ? (
            <div className="space-y-3">
              <Alert
                variant="error"
                title="Não deu para redefinir"
                message={formError}
              />
              <Link
                href="/forgot-password"
                className="inline-block text-sm text-brand-500 hover:text-brand-600"
              >
                Pedir um novo link
              </Link>
            </div>
          ) : null}

          <div>
            <Label htmlFor="password">
              Nova senha <span className="text-error-500">*</span>
            </Label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Pelo menos 8 caracteres"
                className={FIELD}
                aria-invalid={errors.password ? "true" : "false"}
                aria-describedby={
                  errors.password ? "password-error" : undefined
                }
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                className="absolute z-30 -translate-y-1/2 right-4 top-1/2"
              >
                {showPassword ? (
                  <EyeIcon className="fill-gray-500 dark:fill-gray-400" />
                ) : (
                  <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400" />
                )}
              </button>
            </div>
            {errors.password ? (
              <p
                id="password-error"
                role="alert"
                className="mt-1.5 text-xs text-error-500"
              >
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="confirmation">
              Repetir a nova senha <span className="text-error-500">*</span>
            </Label>
            <input
              id="confirmation"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              className={FIELD}
              aria-invalid={errors.confirmation ? "true" : "false"}
              aria-describedby={
                errors.confirmation ? "confirmation-error" : undefined
              }
              {...register("confirmation")}
            />
            {errors.confirmation ? (
              <p
                id="confirmation-error"
                role="alert"
                className="mt-1.5 text-xs text-error-500"
              >
                {errors.confirmation.message}
              </p>
            ) : null}
          </div>

          <Button className="w-full" size="sm" disabled={isSubmitting}>
            {isSubmitting ? "Salvando…" : "Salvar nova senha"}
          </Button>
        </div>
      </form>
    </div>
  );
}
