/** Languages of the app. Add its texts in `apps/web/src/i18n/locales`. */
export const LANGUAGES = ["pl", "en"] as const;

export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = "pl";

export const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.some((language) => language === value);
