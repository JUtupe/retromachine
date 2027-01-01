import type { UserOrganizationResponse } from "../organization/organization.response";
import type { TeamResponse } from "../team/team.response";
import type { UserRole } from "./user.role";

export interface UserResponse {
  id: string;
  nick: string;
  email: string;
  avatar_link: string;
}

export interface UserWithTeamsResponse extends UserResponse {
  organization: UserOrganizationResponse | null;
  /** False in an organization, and when the server has creating turned off. */
  can_create_organization: boolean;
  teams: (TeamResponse & { role: UserRole })[];
}

export interface UserInTeamResponse extends UserResponse {
  role: UserRole;
}
