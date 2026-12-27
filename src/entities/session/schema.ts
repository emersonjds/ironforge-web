import { z } from "zod";
import {
  ApiSessionSchema,
  SessionSchema,
  SessionUserSchema,
} from "@/shared/lib/auth/session";

export type {
  ApiSession,
  Session,
  SessionUser,
} from "@/shared/lib/auth/session";
export { ApiSessionSchema, SessionSchema, SessionUserSchema };

export const LoginInputSchema = z.object({
  email: z.string().email("Informe um e-mail válido"),
  password: z.string().min(1, "Informe sua senha"),
});
export type LoginInput = z.infer<typeof LoginInputSchema>;

const MIN_CHECKED_EMAIL_NAME = 4;

const passwordContainsEmailName = (password: string, email: string) => {
  const emailName = email.split("@")[0].toLowerCase();
  return (
    emailName.length >= MIN_CHECKED_EMAIL_NAME &&
    password.toLowerCase().includes(emailName)
  );
};

/** Mirrors the coach side of the API's registerBodySchema. */
export const CoachSignUpInputSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, "Informe seu nome")
      .max(80, "Use até 80 caracteres"),
    slug: z
      .string()
      .min(3, "Use pelo menos 3 caracteres")
      .max(40, "Use até 40 caracteres")
      .regex(/^[a-z0-9-]+$/, "Use só letras minúsculas, números e hífen"),
    email: z.string().email("Informe um e-mail válido"),
    password: z
      .string()
      .min(10, "A senha precisa de pelo menos 10 caracteres")
      .max(128, "Use até 128 caracteres"),
  })
  .refine((input) => !passwordContainsEmailName(input.password, input.email), {
    path: ["password"],
    message: "A senha não pode conter o seu e-mail",
  });
export type CoachSignUpInput = z.infer<typeof CoachSignUpInputSchema>;
