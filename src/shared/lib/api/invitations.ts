import {
  type CreateInvitationInput,
  CreateInvitationInputSchema,
  type CreateInvitationResponse,
  CreateInvitationResponseSchema,
  type Invitation,
  InvitationListSchema,
} from "@/entities/invitation";
import { apiDelete, apiGet, apiPost } from "./client";

export function getInvites(): Promise<Invitation[]> {
  return apiGet("/athletes/invites", InvitationListSchema);
}

export function createInvite(
  recipient: CreateInvitationInput,
): Promise<CreateInvitationResponse> {
  const input = CreateInvitationInputSchema.parse(recipient);
  return apiPost("/athletes/invites", input, CreateInvitationResponseSchema);
}

export function deleteInvite(id: string): Promise<void> {
  return apiDelete(`/athletes/invites/${id}`);
}
