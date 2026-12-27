import { useEffect, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";
import { isAnalyticsAvailable } from "@/analytics/analytics";
import { Button } from "@/components/ui/button";
import { useAnalyticsConsentStore } from "@/store/useAnalyticsConsentStore";

export const CookieConsentBanner = () => {
  const { consent, isReviewing } = useAnalyticsConsentStore();

  if (!isAnalyticsAvailable() || (consent !== null && !isReviewing)) {
    return null;
  }

  return <CookieConsentBannerContent />;
};

export const CookieConsentBannerContent = () => {
  const { t } = useTranslation("cookies");
  const setConsent = useAnalyticsConsentStore((state) => state.setConsent);
  const ref = useRef<HTMLElement>(null);

  // Lets the page and the toolbars pinned to the bottom make room for it.
  useEffect(() => {
    const banner = ref.current;
    if (!banner) return;

    const { style } = document.documentElement;
    const observer = new ResizeObserver(() => {
      style.setProperty(
        "--cookie-consent-height",
        `${banner.getBoundingClientRect().height}px`,
      );
    });
    observer.observe(banner);
    return () => {
      observer.disconnect();
      style.removeProperty("--cookie-consent-height");
    };
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        className="h-(--cookie-consent-height) shrink-0"
      />
      <section
        ref={ref}
        aria-label={t("consent.label")}
        data-testid="cookie-consent"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-border bg-card px-4 py-3 text-card-foreground"
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <p className="m-0 text-sm">
            <Trans
              t={t}
              i18nKey="consent.text"
              components={{
                privacy: <Link to="/privacy" className="text-link underline" />,
              }}
            />
          </p>
          <div className="flex shrink-0 gap-3">
            <Button
              variant="outline"
              size="lg"
              className="flex-1 sm:flex-none"
              onClick={() => setConsent("denied")}
            >
              {t("consent.decline")}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="flex-1 sm:flex-none"
              onClick={() => setConsent("granted")}
            >
              {t("consent.accept")}
            </Button>
          </div>
        </div>
      </section>
    </>
  );
};
