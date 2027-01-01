import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import {
  disableAnalytics,
  enableAnalytics,
  trackPageView,
} from "@/analytics/analytics";
import {
  HOME_SCREEN,
  LANDING_SCREEN,
  type Screen,
  toRouteTemplate,
} from "@/analytics/routes";
import { hasStoredSession } from "@/api/auth-session";
import { useUser } from "@/context/user/UserContext.hook";
import {
  CONSENT_KEY,
  useAnalyticsConsentStore,
} from "@/store/useAnalyticsConsentStore";

/**
 * The screen to report. "/" has two: the landing page for guests and the list
 * of teams; null until it is known which of them is going to be shown.
 */
const useScreen = (): Screen | null => {
  const { pathname } = useLocation();
  const { user, isFetchingUser } = useUser();

  // About to open the same screen at the address of their organization.
  if (user?.web_origin && user.web_origin !== window.location.origin) {
    return null;
  }
  const screen = toRouteTemplate(pathname);
  if (screen !== LANDING_SCREEN) return screen;
  if (user) return HOME_SCREEN;
  return isFetchingUser && hasStoredSession() ? null : LANDING_SCREEN;
};

/** Turns analytics on and off with the consent and reports page views. */
export const AnalyticsTracker = () => {
  const screen = useScreen();
  const lastScreen = useRef<Screen | null>(null);
  const consent = useAnalyticsConsentStore((state) => state.consent);
  const sync = useAnalyticsConsentStore((state) => state.sync);

  useEffect(() => {
    const onStorage = ({ key }: StorageEvent) => {
      // The key is null when another tab cleared the whole storage.
      if (key === CONSENT_KEY || key === null) sync();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [sync]);

  useEffect(() => {
    if (consent === "granted") enableAnalytics();
    else disableAnalytics();
  }, [consent]);

  useEffect(() => {
    if (!screen) return;
    // Signing out shows the landing page for a moment, before "/signin".
    const isSigningOut =
      lastScreen.current === HOME_SCREEN && screen === LANDING_SCREEN;
    lastScreen.current = screen;
    if (consent === "granted" && !isSigningOut) trackPageView(screen);
  }, [consent, screen]);

  return null;
};
