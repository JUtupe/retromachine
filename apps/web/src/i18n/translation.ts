import type { Language } from "shared/model/language";

type PluralForm = "zero" | "one" | "two" | "few" | "many" | "other";

/** Plural forms of each language, as in `Intl.PluralRules`. */
type PluralForms = {
  pl: "one" | "few" | "many" | "other";
  en: "one" | "other";
} & Record<Language, PluralForm>;

/**
 * The texts another language needs to match `Source`: the same keys, with the
 * plural forms of that language. A missing or unknown key is a type error:
 *
 *     export const poker = { ... } satisfies Translation<typeof plPoker, "en">;
 */
export type Translation<Source, L extends Language> = {
  [Key in keyof Source as Key extends `${infer Name}_${PluralForm}`
    ? `${Name}_${PluralForms[L]}`
    : Key]: Source[Key] extends string ? string : Translation<Source[Key], L>;
};
