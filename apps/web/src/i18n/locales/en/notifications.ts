import type { notifications as plNotifications } from "@/i18n/locales/pl/notifications";
import type { Translation } from "@/i18n/translation";

export const notifications = {
  retroStarted: "{{teamName}} has started a retrospective",
  join: "Join",
} as const satisfies Translation<typeof plNotifications, "en">;
