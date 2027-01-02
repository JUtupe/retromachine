import type { UserRole } from "../user/user.role";

export interface InviteResponse {
  email: string;
  team_id: string;
  role: UserRole;
}

/** An invitation as the invited person sees it, before they are in the team. */
export interface ReceivedInviteResponse {
  id: string;
  role: UserRole;
  team_name: string;
  /** Joining the team also means joining its organization. */
  organization_name: string | null;
  organization_logo_id: string | null;
  invited_by: string | null;
}
