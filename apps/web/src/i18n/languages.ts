import {
  DEFAULT_LANGUAGE,
  isLanguage,
  type Language,
} from "shared/model/language";

/** Each language in its own words, so people find theirs in any language. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  pl: "Polski",
  en: "English",
};

const CRAWLER = /bot|crawl|spider/i;

/** The first language of the browser that the app has; English otherwise. */
export const detectLanguage = ({
  languages,
  userAgent,
}: Pick<Navigator, "languages" | "userAgent">): Language => {
  // Crawlers report an English browser. They have to see the same language as
  // the title, description and prerendered text of the public pages.
  if (CRAWLER.test(userAgent)) return DEFAULT_LANGUAGE;

  return (
    languages
      .map((tag) => tag.toLowerCase().split("-")[0])
      .find((code) => isLanguage(code)) ?? "en"
  );
};
