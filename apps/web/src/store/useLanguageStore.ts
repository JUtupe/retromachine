import { isLanguage, type Language } from "shared/model/language";
import { create } from "zustand";
import { i18n, loadLanguage } from "@/i18n";
import { detectLanguage } from "@/i18n/languages";
import { sharedStorage } from "@/lib/sharedStorage";

/** Also read by index.html. */
export const LANGUAGE_KEY = "retromachina:language";

export type LanguagePreference = Language | "system";

const read = (): LanguagePreference => {
  try {
    const value = sharedStorage.getItem(LANGUAGE_KEY);
    return isLanguage(value) ? value : "system";
  } catch {
    return "system";
  }
};

const write = (preference: LanguagePreference) => {
  try {
    if (preference === "system") sharedStorage.removeItem(LANGUAGE_KEY);
    else sharedStorage.setItem(LANGUAGE_KEY, preference);
  } catch {
    // Without storage the choice lasts until the page is closed.
  }
};

type LanguageStore = {
  /** "system" follows the language of the browser. */
  preference: LanguagePreference;
  /** Rejects, and changes nothing, when the texts cannot be downloaded. */
  setPreference: (preference: LanguagePreference) => Promise<void>;
};

let latestRequest: LanguagePreference;

export const useLanguageStore = create<LanguageStore>((set) => ({
  preference: read(),
  setPreference: async (preference) => {
    latestRequest = preference;
    const language =
      preference === "system" ? detectLanguage(navigator) : preference;
    await loadLanguage(language);
    // A slower download must not undo a newer choice.
    if (latestRequest !== preference) return;

    await i18n.changeLanguage(language);
    write(preference);
    set({ preference });
  },
}));
