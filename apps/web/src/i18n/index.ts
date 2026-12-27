import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import type { Language } from "shared/model/language";

// Each language is a separate chunk; only the one in use is downloaded.
const loaders: Record<Language, () => Promise<Record<string, object>>> = {
  pl: () => import("@/i18n/locales/pl").then((module) => module.pl),
  en: () => import("@/i18n/locales/en").then((module) => module.en),
};

void i18next.use(initReactI18next).init({
  resources: {},
  defaultNS: "common",
  // React escapes the texts itself.
  interpolation: { escapeValue: false },
});

export const loadLanguage = async (language: Language) => {
  const namespaces = await loaders[language]();
  for (const [namespace, texts] of Object.entries(namespaces)) {
    i18next.addResourceBundle(language, namespace, texts);
  }
};

/**
 * For code outside React components. Call it when the text is needed, never
 * while a module loads: the language can change later.
 */
export const i18n = i18next;
