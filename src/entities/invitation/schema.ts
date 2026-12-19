import { z } from "zod";

// Réplica de ../ironforge-api/docs/openapi.json (endpoints /athletes/invites).

/** GET /athletes/invites item. */
export const InvitationSchema = z.object({
  id: z.string(),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  expiresAt: z.string().datetime(),
  createdAt: z.string().datetime(),
});
export type Invitation = z.infer<typeof InvitationSchema>;

export const InvitationListSchema = z.array(InvitationSchema);

/** POST /athletes/invites body — e-mail é opcional (convite por link puro é válido). */
export const CreateInvitationInputSchema = z.object({
  email: z.string().email("E-mail inválido").optional(),
  phone: z.string().optional(),
});
export type CreateInvitationInput = z.infer<typeof CreateInvitationInputSchema>;

/** POST /athletes/invites response — token/deepLink só aparecem na criação. */
export const CreateInvitationResponseSchema = z.object({
  id: z.string(),
  token: z.string(),
  deepLink: z.string(),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  expiresAt: z.string().datetime(),
});
export type CreateInvitationResponse = z.infer<
  typeof CreateInvitationResponseSchema
>;
