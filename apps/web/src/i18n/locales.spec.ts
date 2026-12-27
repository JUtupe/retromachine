import { LANGUAGES, type Language } from "shared/model/language";
import { describe, expect, test } from "vitest";
import { en } from "@/i18n/locales/en";
import { pl } from "@/i18n/locales/pl";

type Texts = { [key: string]: string | Texts };

const LOCALES: Record<Language, Texts> = { pl, en };

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

/** Every text of a language by its full key, e.g. "poker.deck.saved". */
const flatten = (texts: Texts, prefix = ""): [string, string][] =>
  Object.entries(texts).flatMap(([key, value]) =>
    typeof value === "string"
      ? [[`${prefix}${key}`, value] as [string, string]]
      : flatten(value, `${prefix}${key}.`),
  );

const withoutPlural = (key: string) => key.replace(PLURAL_SUFFIX, "");

const uniqueSorted = (values: string[]) => [...new Set(values)].sort();

/** Variables and tags, e.g. ["</b>", "<b>", "{{count}}"]. */
const getPlaceholders = (text: string) =>
  uniqueSorted(text.match(/\{\{.*?\}\}|<\/?\w+\s*\/?>/g) ?? []);

const allKeys = uniqueSorted(
  Object.values(LOCALES)
    .flatMap((texts) => flatten(texts))
    .map(([key]) => withoutPlural(key)),
);

const plPlaceholders = new Map<string, string[]>();
for (const [key, text] of flatten(LOCALES.pl)) {
  const name = withoutPlural(key);
  plPlaceholders.set(
    name,
    uniqueSorted([
      ...(plPlaceholders.get(name) ?? []),
      ...getPlaceholders(text),
    ]),
  );
}

describe.each(LANGUAGES)("texts in %s", (language) => {
  const texts = flatten(LOCALES[language]);
  const keys = new Set(texts.map(([key]) => key));

  test("no key of another language is missing", () => {
    const present = new Set([...keys].map(withoutPlural));

    expect(allKeys.filter((key) => !present.has(key))).toEqual([]);
  });

  test("plurals have exactly the forms of the language", () => {
    const forms = new Intl.PluralRules(language).resolvedOptions()
      .pluralCategories;
    const names = uniqueSorted(
      [...keys].filter((key) => PLURAL_SUFFIX.test(key)).map(withoutPlural),
    );
    const expected = names.flatMap((name) =>
      forms.map((form) => `${name}_${form}`),
    );

    expect(names).not.toEqual([]);
    expect([...keys].filter((key) => PLURAL_SUFFIX.test(key)).sort()).toEqual(
      expected.sort(),
    );
  });

  test("no text is empty", () => {
    expect(texts.filter(([, text]) => text.trim() === "")).toEqual([]);
  });

  test("variables and tags are the same as in Polish", () => {
    // A single plural form may leave the number out ("one card").
    const placeholders = new Map<string, string[]>();
    for (const [key, text] of texts) {
      const name = withoutPlural(key);
      placeholders.set(
        name,
        uniqueSorted([
          ...(placeholders.get(name) ?? []),
          ...getPlaceholders(text),
        ]),
      );
    }

    expect(Object.fromEntries(placeholders)).toEqual(
      Object.fromEntries(plPlaceholders),
    );
  });
});
