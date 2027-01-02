import { create } from "zustand";
import { sharedStorage } from "@/lib/sharedStorage";

export const CONSENT_KEY = "retromachina:analytics-consent";

export type AnalyticsConsent = "granted" | "denied";

const read = (): AnalyticsConsent | null => {
  try {
    const value = sharedStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
};

type AnalyticsConsentStore = {
  /** Null until the user decides. Analytics must stay off then. */
  consent: AnalyticsConsent | null;
  /** The user asked to change an earlier decision. */
  isReviewing: boolean;
  setConsent: (consent: AnalyticsConsent) => void;
  review: () => void;
  /** Re-reads the decision after another tab changed it. */
  sync: () => void;
};

export const useAnalyticsConsentStore = create<AnalyticsConsentStore>(
  (set) => ({
    consent: read(),
    isReviewing: false,
    setConsent: (consent) => {
      try {
        sharedStorage.setItem(CONSENT_KEY, consent);
      } catch {
        // Without storage the decision lasts until the page is closed.
      }
      set({ consent, isReviewing: false });
    },
    review: () => set({ isReviewing: true }),
    sync: () => set({ consent: read() }),
  }),
);
