import { describe, expect, test } from "vitest";
import { detectLanguage } from "@/i18n/languages";

const CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const GOOGLEBOT =
  "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

describe("detectLanguage", () => {
  test.each([
    { languages: ["pl-PL", "en-US"], expected: "pl" },
    { languages: ["en-GB", "pl"], expected: "en" },
    { languages: ["PL"], expected: "pl" },
    // The first language that the app has, not just the first one.
    { languages: ["de-DE", "pl"], expected: "pl" },
    { languages: ["de-DE"], expected: "en" },
    { languages: [], expected: "en" },
  ])("$languages -> $expected", ({ languages, expected }) => {
    expect(detectLanguage({ languages, userAgent: CHROME })).toBe(expected);
  });

  test("crawlers get the language of the prerendered pages", () => {
    expect(detectLanguage({ languages: ["en-US"], userAgent: GOOGLEBOT })).toBe(
      "pl",
    );
  });
});
