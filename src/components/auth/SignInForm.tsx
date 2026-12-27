"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import Label from "@/components/form/Label";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { useAuth } from "@/context/AuthContext";
import { type LoginInput, LoginInputSchema, signIn } from "@/entities/session";
import { ChevronLeftIcon, EyeCloseIcon, EyeIcon } from "@/icons";
import { ApiError } from "@/shared/lib/api/client";
import { saveSession } from "@/shared/lib/auth/session";

// Só existe em `next dev`: o build de produção elimina o ramo inteiro, então as
// credenciais nunca chegam ao bundle publicado. Preencha em .env.development.local,
// que é gitignored.
const devCredentials =
  process.env.NODE_ENV === "development"
    ? {
        email: process.env.NEXT_PUBLIC_DEV_EMAIL ?? "",
        password: process.env.NEXT_PUBLIC_DEV_PASSWORD ?? "",
      }
    : { email: "", password: "" };

export default function SignInForm() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(LoginInputSchema),
    defaultValues: devCredentials,
  });

  const field =
    "h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-base shadow-theme-xs sm:text-sm placeholder:text-gray-400 focus:outline-hidden focus:ring-3 bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800";

  const onSubmit = async (values: LoginInput) => {
    setFormError(null);
    try {
      saveSession(await signIn(values));
      refresh();
      router.push("/");
    } catch (error) {
      const code = error instanceof ApiError ? error.code : undefined;
      setFormError(
        code === "ATHLETE_ACCOUNT"
          ? "Esta conta é de aluno. Baixe o aplicativo IronForge para ver seus treinos — este painel é do personal."
          : error instanceof ApiError && error.status === 401
            ? "E-mail ou senha inválidos."
            : "Não foi possível entrar. Tente novamente.",
      );
    }
  };

  return (
    <div className="flex flex-col flex-1 lg:w-1/2 w-full">
      <div className="w-full max-w-md sm:pt-10 mx-auto mb-5">
        <Link
          href="/"
          className="inline-flex items-center text-sm text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
        >
          <ChevronLeftIcon />
          Voltar ao início
        </Link>
      </div>
      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
              Entrar
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Entre com seu e-mail e senha para acessar o painel.
            </p>
          </div>
          <div>
            {formError ? (
              <div className="mb-5">
                <Alert
                  variant="error"
                  title="Não foi possível entrar"
                  message={formError}
                />
              </div>
            ) : null}
            <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="space-y-6">
                <div>
                  <Label htmlFor="signin-email">
                    E-mail <span className="text-error-500">*</span>{" "}
                  </Label>
                  <input
                    id="signin-email"
                    placeholder="voce@exemplo.com"
                    type="email"
                    autoComplete="email"
                    aria-invalid={errors.email ? true : undefined}
                    className={field}
                    {...register("email")}
                  />
                  {errors.email ? (
                    <p className="mt-1 text-theme-xs text-error-500">
                      {errors.email.message}
                    </p>
                  ) : null}
                </div>
                <div>
                  <Label htmlFor="signin-password">
                    Senha <span className="text-error-500">*</span>{" "}
                  </Label>
                  <div className="relative">
                    <input
                      id="signin-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Digite sua senha"
                      autoComplete="current-password"
                      aria-invalid={errors.password ? true : undefined}
                      className={field}
                      {...register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? "Ocultar senha" : "Mostrar senha"
                      }
                      className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
                    >
                      {showPassword ? (
                        <EyeIcon className="fill-gray-500 dark:fill-gray-400" />
                      ) : (
                        <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400" />
                      )}
                    </button>
                  </div>
                  {errors.password ? (
                    <p className="mt-1 text-theme-xs text-error-500">
                      {errors.password.message}
                    </p>
                  ) : null}
                </div>
                <div className="flex justify-end">
                  <Link
                    href="/forgot-password"
                    className="text-theme-sm text-brand-500 hover:text-brand-600 dark:text-brand-400"
                  >
                    Esqueceu a senha?
                  </Link>
                </div>
                <div>
                  <Button className="w-full" size="sm" disabled={isSubmitting}>
                    {isSubmitting ? "Entrando…" : "Entrar"}
                  </Button>
                </div>
              </div>
            </form>
            <p className="mt-5 text-sm text-center text-gray-700 dark:text-gray-400 sm:text-start">
              Ainda não tem conta?{" "}
              <Link
                href="/signup"
                className="text-brand-500 hover:text-brand-600 dark:text-brand-400"
              >
                Criar conta
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
