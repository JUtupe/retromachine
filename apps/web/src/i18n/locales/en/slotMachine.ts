import type { slotMachine as plSlotMachine } from "@/i18n/locales/pl/slotMachine";
import type { Translation } from "@/i18n/translation";

export const slotMachine = {
  title: "Slot machine",
  hide: "Hide the slot machine",
  lever: "Pull the lever and draw a person",
  leverHint: "Pull down or press Enter",
} as const satisfies Translation<typeof plSlotMachine, "en">;
