import type { common as plCommon } from "@/i18n/locales/pl/common";
import type { Translation } from "@/i18n/translation";

export const common = {
  pageTitle: "Online retrospectives and planning poker | Retromachine",
  dateFormat: "D MMM YYYY",
  dateTimeFormat: "D MMM YYYY, HH:mm",

  add: "Add",
  cancel: "Cancel",
  close: "Close",
  delete: "Delete",
  edit: "Edit",
  save: "Save",
  yes: "Yes",
  no: "No",

  loading: "Loading…",
  error: "Something went wrong",
  linkCopied: "Link copied to clipboard",
  unassigned: "Unassigned",

  cards_one: "{{count}} card",
  cards_other: "{{count}} cards",

  votes_one: "{{count}} vote",
  votes_other: "{{count}} votes",
} as const satisfies Translation<typeof plCommon, "en">;
