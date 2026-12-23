import { isAnalyticsAvailable } from "@/analytics/analytics";
import { useAnalyticsConsentStore } from "@/store/useAnalyticsConsentStore";

/** Reopens the consent banner, so the decision can be changed at any time. */
export const CookieSettingsButton = ({ className }: { className?: string }) => {
  const review = useAnalyticsConsentStore((state) => state.review);

  if (!isAnalyticsAvailable()) return null;

  return (
    <button type="button" className={className} onClick={review}>
      Ustawienia cookies
    </button>
  );
};
