"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { useAuth } from "@/context/AuthContext";
import {
  type CoachSignUpInput,
  CoachSignUpInputSchema,
  signUpCoach,
} from "@/entities/session";
import { ChevronLeftIcon, EyeCloseIcon, EyeIcon } from "@/icons";
import { ApiError } from "@/shared/lib/api/client";
import { saveSession } from "@/shared/lib/auth/session";

const LEGAL_SITE = "https://lp-production-ccfec23a.up.railway.app";
const LEGAL_LINK_CLASS =
  "text-gray-800 underline underline-offset-2 dark:text-white/90";

const FIELDS = [
  {
    name: "displayName",
    label: "Nome",
    type: "text",
    placeholder: "Como seus alunos conhecem você",
    autoComplete: "name",
  },
  {
    name: "slug",
    label: "Endereço da sua página",
    type: "text",
    placeholder: "joao-silva",
    autoComplete: "off",
  },
  {
    name: "email",
    label: "E-mail",
    type: "email",
    placeholder: "voce@exemplo.com",
    autoComplete: "email",
  },
  {
    name: "password",
    label: "Senha",
    type: "password",
    placeholder: "Pelo menos 10 caracteres",
    autoComplete: "new-password",
  },
] as const;

type Refusal = { field: keyof CoachSignUpInput | "root"; message: string };

const refusalFor = (error: unknown): Refusal => {
  if (error instanceof ApiError) {
    if (error.code === "EMAIL_ALREADY_REGISTERED")
      return {
        field: "email",
        message: "Este e-mail já tem conta. Entre ou recupere a senha.",
      };
    if (error.code === "SLUG_ALREADY_TAKEN")
      return {
        field: "slug",
        message: "Este endereço já está em uso. Escolha outro.",
      };
    if (error.status === 422)
      return { field: "password", message: "Escolha uma senha menos comum." };
    if (error.status === 429)
      return {
        field: "root",
        message: "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
      };
  }
  return {
    field: "root",
    message: "Não foi possível criar a conta. Tente novamente.",
  };
};

export default function SignUpForm() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<CoachSignUpInput>({
    resolver: zodResolver(CoachSignUpInputSchema),
  });

  const onSubmit = async (values: CoachSignUpInput) => {
    try {
      saveSession(await signUpCoach(values));
      refresh();
      router.push("/");
    } catch (error) {
      const { field, message } = refusalFor(error);
      setError(field, { message }, { shouldFocus: field !== "root" });
    }
  };

  return (
    <div className="flex flex-col flex-1 lg:w-1/2 w-full overflow-y-auto no-scrollbar">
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
        <div className="mb-5 sm:mb-8">
          <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
            Criar conta
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Preencha seus dados para criar sua conta de personal.
          </p>
        </div>
        {errors.root?.message ? (
          <div className="mb-5" role="alert">
            <Alert
              variant="error"
              title="Conta não criada"
              message={errors.root.message}
            />
          </div>
        ) : null}
        <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-5">
            {FIELDS.map(({ name, label, type, ...field }) => {
              const message = errors[name]?.message;
              const inputId = `signup-${name}`;
              return (
                <div key={name}>
                  <Label htmlFor={inputId}>
                    {label} <span className="text-error-500">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id={inputId}
                      type={type === "password" && showPassword ? "text" : type}
                      className={type === "password" ? "pr-12" : ""}
                      error={Boolean(message)}
                      aria-describedby={
                        message ? `${inputId}-error` : undefined
                      }
                      {...field}
                      {...register(name)}
                    />
                    {type === "password" ? (
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={
                          showPassword ? "Ocultar senha" : "Mostrar senha"
                        }
                        className="absolute inset-y-0 right-0 z-30 flex w-11 cursor-pointer items-center justify-center"
                      >
                        {showPassword ? (
                          <EyeIcon className="fill-gray-500 dark:fill-gray-400" />
                        ) : (
                          <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400" />
                        )}
                      </button>
                    ) : null}
                  </div>
                  {message ? (
                    <p
                      id={`${inputId}-error`}
                      role="alert"
                      className="mt-1 text-theme-xs text-error-500"
                    >
                      {message}
                    </p>
                  ) : null}
                </div>
              );
            })}
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Ao criar a conta, você concorda com os{" "}
              <a
                href={`${LEGAL_SITE}/termos/`}
                target="_blank"
                rel="noreferrer"
                className={LEGAL_LINK_CLASS}
              >
                Termos de Uso
              </a>{" "}
              e com a{" "}
              <a
                href={`${LEGAL_SITE}/privacidade/`}
                target="_blank"
                rel="noreferrer"
                className={LEGAL_LINK_CLASS}
              >
                Política de Privacidade
              </a>
              .
            </p>
            <Button
              className="w-full"
              size="sm"
              disabled={isSubmitting || isSubmitSuccessful}
            >
              {isSubmitting ? "Criando conta…" : "Criar conta"}
            </Button>
          </div>
        </form>
        <p className="mt-5 text-sm text-center text-gray-700 dark:text-gray-400 sm:text-start">
          Já tem conta?{" "}
          <Link
            href="/signin"
            className="text-brand-500 hover:text-brand-600 dark:text-brand-400"
          >
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}
