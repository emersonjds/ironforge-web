import { z } from "zod";

export const InvitationSchema = z.object({
  id: z.string(),
  email: z.string().email().nullable(),
  inviteUrl: z.string().url(),
  status: z.literal("pending"),
  createdAt: z.string().datetime(),
});
export type Invitation = z.infer<typeof InvitationSchema>;

// input: e-mail é opcional (convite por link puro é válido)
export const InvitationInputSchema = z.object({
  email: z.string().email("E-mail inválido").nullable(),
});
export type InvitationInput = z.infer<typeof InvitationInputSchema>;
