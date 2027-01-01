/** Small letters and digits in groups divided by single hyphens. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const MIN_ORGANIZATION_SLUG_LENGTH = 3;
/** One label of a domain name has at most 63 characters. */
export const MAX_ORGANIZATION_SLUG_LENGTH = 40;
export const MAX_TEAM_SLUG_LENGTH = 60;

/**
 * An organization gets a subdomain, so these would take over an address that
 * belongs to the app or look like an official one.
 */
export const RESERVED_ORGANIZATION_SLUGS: readonly string[] = [
  "about",
  "account",
  "accounts",
  "admin",
  "api",
  "app",
  "assets",
  "auth",
  "autoconfig",
  "autodiscover",
  "billing",
  "blog",
  "cdn",
  "contact",
  "dev",
  "docs",
  "ftp",
  "help",
  "imap",
  "login",
  "mail",
  "news",
  "ns1",
  "ns2",
  "official",
  "pop",
  "privacy",
  "retro",
  "retromachina",
  "retromachine",
  "security",
  "signin",
  "smtp",
  "sso",
  "staging",
  "static",
  "status",
  "storybook",
  "support",
  "test",
  "webmail",
  "websocket",
  "www",
];

/** Screens of the app under `/team/`. */
export const RESERVED_TEAM_SLUGS: readonly string[] = ["create"];

// Letters that Unicode does not treat as a base letter with a mark.
const LETTERS: Record<string, string> = {
  ł: "l",
  đ: "d",
  ø: "o",
  æ: "ae",
  œ: "oe",
  ß: "ss",
  ı: "i",
};

/**
 * "Zespół Łódź" -> "zespol-lodz". Empty when the name has no letters or digits
 * that can be written this way, for example only emoji.
 */
export const toSlug = (name: string, maxLength: number): string =>
  name
    .toLowerCase()
    .replace(/[łđøæœßı]/g, (letter) => LETTERS[letter])
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, maxLength)
    .replace(/-+$/, "");
