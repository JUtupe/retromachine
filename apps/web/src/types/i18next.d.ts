import "i18next";
import type { pl } from "@/i18n/locales/pl";

// Makes every key passed to `t` and `Trans` checked against the Polish texts.
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: typeof pl;
  }
}
