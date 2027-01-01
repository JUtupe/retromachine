import { toast } from "sonner";
import { trackEvent } from "@/analytics/analytics";
import type { AnalyticsError } from "@/analytics/events";

/** Tells the user that something has failed and counts it in the analytics. */
export const showError = (error: AnalyticsError, message: string) => {
  toast.error(message);
  trackEvent("error_shown", { error });
};
