export interface TeamResponse {
  id: string;
  name: string;
  organization_id: string | null;
  /** Unique in the organization; null for a team without one. */
  slug: string | null;
  invite_key?: string | null;
}
