import {
  InvitationListSchema,
  CreateInvitationInputSchema,
  CreateInvitationResponseSchema,
  type Invitation,
  type CreateInvitationResponse,
} from "@/entities/invitation";
import { apiGet, apiPost, apiDelete } from "./client";

export function getInvites(): Promise<Invitation[]> {
  return apiGet("/athletes/invites", InvitationListSchema);
}

export function createInvite(email?: string): Promise<CreateInvitationResponse> {
  const input = CreateInvitationInputSchema.parse(email ? { email } : {});
  return apiPost("/athletes/invites", input, CreateInvitationResponseSchema);
}

export function deleteInvite(id: string): Promise<void> {
  return apiDelete(`/athletes/invites/${id}`);
}
