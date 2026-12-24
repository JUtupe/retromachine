import { useSyncExternalStore } from "react";
import { addAuthTokenChangedListener } from "@/api/auth-session";

const readAuthToken = () => localStorage.getItem("Bearer");

/** The current access token; it changes with every refresh of the session. */
export const useAuthToken = () =>
  useSyncExternalStore(addAuthTokenChangedListener, readAuthToken);
