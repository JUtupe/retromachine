export interface TeamResponse {
  id: string;
  name: string;
  organization_id: string | null;
  /** Unique in the organization; null for a team without one. */
  slug: string | null;
  invite_key?: string | null;
}

/** What a person with the invitation link sees before they join. */
export interface InvitedTeamResponse extends TeamResponse {
  /** Joining the team joins this organization as well. */
  organization_name: string | null;
  organization_logo_id: string | null;
}
