import type { UserRole } from "../user/user.role";

export interface OrganizationResponse {
  id: string;
  name: string;
  slug: string;
  /** The image is at `organization-logos/:id`. */
  logo_id: string | null;
}

/** The organization of the signed-in user. */
export interface UserOrganizationResponse extends OrganizationResponse {
  role: UserRole;
}

/** What managers see of every team, also of those they do not belong to. */
export interface OrganizationTeamResponse {
  id: string;
  name: string;
  slug: string;
  members_count: number;
}
