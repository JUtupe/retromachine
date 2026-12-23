import { useEffect } from "react";
import { useLocation } from "react-router";
import {
  disableAnalytics,
  enableAnalytics,
  trackPageView,
} from "@/analytics/analytics";
import {
  CONSENT_KEY,
  useAnalyticsConsentStore,
} from "@/store/useAnalyticsConsentStore";

/** Turns analytics on and off with the consent and reports page views. */
export const AnalyticsTracker = () => {
  const { pathname } = useLocation();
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
    if (consent === "granted") trackPageView(pathname);
  }, [consent, pathname]);

  return null;
};
