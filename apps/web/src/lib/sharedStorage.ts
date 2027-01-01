import Cookies from "js-cookie";
import { isSubdomain, MAIN_HOSTNAME } from "@/lib/webAddress";

/**
 * Storage for the choices of a browser (language, theme, consent...), which have to
 * be the same at the main address and on the subdomains of organizations.
 * `localStorage` is separate for each of them, so a cookie carries the value along.
 * Never keep anything secret here: every request sends the cookies.
 */
const COOKIE_LIFETIME_DAYS = 365;

const getCookieOptions = () => {
  const { hostname, protocol } = window.location;
  // "localhost" and a storybook have no subdomains to share anything with.
  const isShared =
    MAIN_HOSTNAME.includes(".") &&
    (hostname === MAIN_HOSTNAME || isSubdomain(hostname));
  return isShared
    ? ({
        domain: MAIN_HOSTNAME,
        sameSite: "lax",
        secure: protocol === "https:",
      } as const)
    : undefined;
};

const writeCookie = (key: string, value: string) => {
  const options =
    typeof window === "undefined" ? undefined : getCookieOptions();
  if (options) {
    Cookies.set(key, value, { ...options, expires: COOKIE_LIFETIME_DAYS });
  }
};

/** Throws where `localStorage` does, for example when the browser blocks it. */
export const sharedStorage = {
  getItem: (key: string): string | null => {
    const saved = localStorage.getItem(key);
    if (typeof window === "undefined" || !getCookieOptions()) return saved;

    const shared = Cookies.get(key);
    if (shared !== undefined) return shared;
    // Chosen before there was the cookie.
    if (saved !== null) writeCookie(key, saved);
    return saved;
  },
  setItem: (key: string, value: string): void => {
    writeCookie(key, value);
    localStorage.setItem(key, value);
  },
  removeItem: (key: string): void => {
    const options =
      typeof window === "undefined" ? undefined : getCookieOptions();
    if (options) Cookies.remove(key, options);
    localStorage.removeItem(key);
  },
};
