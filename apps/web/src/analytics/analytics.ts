import { readCampaign } from "@/analytics/campaign";
import type { AnalyticsEvents } from "@/analytics/events";
import { type Screen, toRouteTemplate } from "@/analytics/routes";
import { getMainOrigin } from "@/lib/webAddress";

declare global {
  interface Window {
    dataLayer?: unknown[];
    [gaDisableFlag: `ga-disable-${string}`]: boolean | undefined;
  }
}

/** 14 months, the same as the data retention set in GA4. */
const COOKIE_LIFETIME_SECONDS = 14 * 30 * 24 * 60 * 60;
const SCRIPT_ID = "google-analytics";

let enabled = false;
/**
 * Read before the user can go to another page, as the consent may come later.
 * Goes only with the first page view: it says where the whole visit is from.
 */
let campaign =
  typeof window === "undefined" ? "" : readCampaign(window.location.search);

/**
 * Production builds with RETRO_WEB_GA_MEASUREMENT_ID set carry the id in a
 * meta tag (see vite.config.ts). Null everywhere else: dev, e2e, Storybook
 * and the build-time prerender.
 */
export const getMeasurementId = (): string | null => {
  if (typeof document === "undefined") return null;
  return (
    document.querySelector<HTMLMetaElement>('meta[name="ga-measurement-id"]')
      ?.content || null
  );
};

export const isAnalyticsAvailable = () => getMeasurementId() !== null;

function gtag(..._args: unknown[]) {
  window.dataLayer ??= [];
  // gtag.js only understands the raw `arguments` object, not an array.
  // biome-ignore lint/complexity/noArguments: required by gtag.js
  window.dataLayer.push(arguments);
}

/** Origin of an external referrer; its path and query may be sensitive. */
const getReferrer = () => {
  try {
    const origin = getMainOrigin(new URL(document.referrer));
    const isInternal = origin === getMainOrigin(window.location);
    // Returning from the Google sign-in is not a traffic source.
    const isSignIn = origin === "https://accounts.google.com";
    return isInternal || isSignIn ? "" : origin;
  } catch {
    return "";
  }
};

/** Loads Google Analytics. Call only after the user has agreed to it. */
export const enableAnalytics = () => {
  const measurementId = getMeasurementId();
  if (!measurementId || enabled) return;

  enabled = true;
  window[`ga-disable-${measurementId}`] = false;
  if (document.getElementById(SCRIPT_ID)) return;

  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
  gtag("js", new Date());
  setPage(toRouteTemplate(window.location.pathname));
  gtag("config", measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: COOKIE_LIFETIME_SECONDS,
  });

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.append(script);
};

/** Stops sending data and removes the analytics cookies. */
export const disableAnalytics = () => {
  const measurementId = getMeasurementId();
  if (!measurementId) return;

  enabled = false;
  window[`ga-disable-${measurementId}`] = true;
  deleteAnalyticsCookies();
};

/** Overrides the real URL, which gtag.js would otherwise attach to events. */
const setPage = (screen: Screen) => {
  gtag("set", {
    page_location: getMainOrigin(window.location) + screen + campaign,
    page_referrer: getReferrer(),
    page_title: screen,
  });
};

export const trackPageView = (screen: Screen) => {
  if (!enabled) return;
  setPage(screen);
  gtag("event", "page_view");
  campaign = "";
};

/** See AnalyticsEvents for what an event may carry. */
export const trackEvent = <Name extends keyof AnalyticsEvents>(
  name: Name,
  ...params: AnalyticsEvents[Name] extends undefined
    ? []
    : [params: AnalyticsEvents[Name]]
) => {
  if (!enabled) return;
  gtag("event", name, ...params);
};

const deleteAnalyticsCookies = () => {
  const names = document.cookie
    .split("; ")
    .map((cookie) => cookie.split("=")[0])
    .filter((name) => name === "_ga" || name.startsWith("_ga_"));
  // gtag.js picks the widest domain it can, so try every parent domain.
  const labels = window.location.hostname.split(".");
  const domains = labels.map((_, index) => labels.slice(index).join("."));

  for (const name of names) {
    const expired = `${name}=; Max-Age=0; Path=/`;
    // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not available in every supported browser
    document.cookie = expired;
    for (const domain of domains) {
      // biome-ignore lint/suspicious/noDocumentCookie: as above
      document.cookie = `${expired}; Domain=${domain}`;
    }
  }
};
