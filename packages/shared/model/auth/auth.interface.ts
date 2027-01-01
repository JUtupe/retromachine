export interface AuthParams {
  code: string;
  scope: string;
  authUser: string;
  prompt: string;
  state: string;
}

export interface AuthResponse {
  access_token: string;
  expires_at: number;
}

export interface LoginResponse extends AuthResponse {
  /** Whether this sign-in created the account. */
  is_new_user: boolean;
  /** Origin of the organization that the sign-in started from, if any. */
  return_to: string | null;
}
