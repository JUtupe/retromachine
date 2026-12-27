import type { menu as plMenu } from "@/i18n/locales/pl/menu";
import type { Translation } from "@/i18n/translation";

export const menu = {
  goHome: "Go to the home page",
  open: "Open the account menu",
  whatsNew: "What's new",
  settings: "Settings",
  createTeam: "Create a team",
  gramophone: "Gramophone",
  about: "About the app",
  reportBug: "Report a bug",
  bugSubject: "Retromachine bug",
  bugBody: "Describe the bug:",
  signOut: "Sign out",
  version: "Version {{version}}",
} as const satisfies Translation<typeof plMenu, "en">;
