import type { gramophone as plGramophone } from "@/i18n/locales/pl/gramophone";
import type { Translation } from "@/i18n/translation";

export const gramophone = {
  title: "Gramophone",
  open: "Open the gramophone",
  description:
    "Background music for writing cards. Drag a record onto the platter to play it, or take it off to stop the music.",
  crate: "Record crate",
  nowPlaying: "Now playing: {{vinyl}}",
  nothingPlaying: "Nothing is playing. Pick a record from the crate.",
} as const satisfies Translation<typeof plGramophone, "en">;
