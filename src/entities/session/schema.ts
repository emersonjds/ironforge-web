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
