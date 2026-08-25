import { z } from "zod";
import { SessionSchema, SessionUserSchema } from "@/shared/lib/auth/session";

export { SessionSchema, SessionUserSchema };
export type { Session, SessionUser } from "@/shared/lib/auth/session";

export const LoginInputSchema = z.object({
  email: z.string().email("Informe um e-mail válido"),
  password: z.string().min(1, "Informe sua senha"),
});
export type LoginInput = z.infer<typeof LoginInputSchema>;
