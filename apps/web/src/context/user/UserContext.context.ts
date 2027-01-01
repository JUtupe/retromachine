import { createContext } from "react";
import type { AuthParams } from "shared/model/auth/auth.interface";
import type { UserWithTeamsResponse } from "shared/model/user/user.response";

interface SignInResult {
  isNewUser: boolean;
  /** Origin that the user started from, if it was not this one. */
  returnTo: string | null;
}

export interface UserContextValue {
  user: UserWithTeamsResponse | null;
  isFetchingUser: boolean;
  refreshUser: () => Promise<void>;
  login: (params: AuthParams) => Promise<SignInResult>;
  logout: () => Promise<void>;
}

export const UserContext = createContext<UserContextValue>({
  user: null,
  isFetchingUser: false,
  refreshUser: () => {
    return Promise.reject();
  },
  login: () => {
    return Promise.reject();
  },
  logout: () => {
    return Promise.reject();
  },
});
