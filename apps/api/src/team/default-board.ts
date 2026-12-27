import type { Language } from "shared/model/language";

/** Columns of a new team board, in order; new tasks land in the first one. */
export const DEFAULT_COLUMN_NAMES: Record<Language, readonly string[]> = {
  pl: ["Do zrobienia", "W trakcie", "Wstrzymane", "Zrobione"],
  en: ["To do", "In progress", "On hold", "Done"],
};
