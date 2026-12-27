import type { settings as plSettings } from "@/i18n/locales/pl/settings";
import type { Translation } from "@/i18n/translation";

export const settings = {
  title: "Settings",
  sounds: "Sound effects",
  soundsVolume: "Effects volume",
  music: "Music",
  musicVolume: "Music volume",
  language: "Language",
  languageSystem: "Browser language",
  languageError: "The language could not be changed",
  theme: "Theme",
  themes: {
    light: "Light",
    dark: "Dark",
    system: "System",
  },
  retro: "Retrospective",
  autoReadyAfterVoting: "Mark me as ready once I have voted on topics",
  autoReadyAfterDraw: "Mark me as ready after a slot machine draw",
  showReactions: "Team reactions (tomatoes, applause, confetti…)",
  privacy: "Privacy",
  analytics: "App usage statistics (Google Analytics cookies)",
} as const satisfies Translation<typeof plSettings, "en">;
