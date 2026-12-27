import type { changelog as plChangelog } from "@/i18n/locales/pl/changelog";
import type { Translation } from "@/i18n/translation";

export const changelog = {
  title: "What's new",
  latestDescription: "See what has changed in the latest version.",
  historyDescription: "Everything that has changed in the app.",
  currentVersion: "New",
  doNotShowAgain: "Don't show this again",
  alwaysInMenu: "You can always find the news in the menu.",
  confirm: "Got it",
  showHistory: "Release history",
} as const satisfies Translation<typeof plChangelog, "en">;
