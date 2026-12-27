import type { cookies as plCookies } from "@/i18n/locales/pl/cookies";
import type { Translation } from "@/i18n/translation";

export const cookies = {
  consent: {
    label: "Cookie consent",
    text: "May we use Google Analytics cookies to see how the app is used? We don't send the content of retrospectives, team names or email addresses. You can withdraw your consent at any time. <privacy>Privacy policy</privacy>",
    decline: "Decline",
    accept: "Accept",
  },
  settings: "Cookie settings",
} as const satisfies Translation<typeof plCookies, "en">;
