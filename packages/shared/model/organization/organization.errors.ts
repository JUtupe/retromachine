/** Why the API answered 409 to a change of organizations or their teams. */
export type OrganizationConflict =
  /** The address of the organization or of the team is in use. */
  | "slug_taken"
  /** The account is already in an organization, and there can be only one. */
  | "in_other_organization"
  /** Some members of the moved team are in another one, see `emails`. */
  | "members_in_other_organization"
  /** The user has no organization to move the team to. */
  | "no_organization"
  | "team_in_organization"
  /** An organization cannot stay without an owner. */
  | "last_owner";

export interface OrganizationConflictResponse {
  statusCode: 409;
  error: OrganizationConflict;
  emails?: string[];
}
