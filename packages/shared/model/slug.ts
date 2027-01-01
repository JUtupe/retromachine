/** Small letters and digits in groups divided by single hyphens. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const MIN_ORGANIZATION_SLUG_LENGTH = 3;
/** One label of a domain name has at most 63 characters. */
export const MAX_ORGANIZATION_SLUG_LENGTH = 40;
export const MAX_TEAM_SLUG_LENGTH = 60;

/**
 * An organization gets a subdomain, so these would take over an address that
 * belongs to the app or its servers, or look like an official one. Add a name
 * before using it: an organization may already have any other one.
 */
const RESERVED_ORGANIZATION_SLUGS: readonly string[] = [
  "about",
  "account",
  "accounts",
  "admin",
  "analytics",
  "api",
  "app",
  "assets",
  "auth",
  "autoconfig",
  "autodiscover",
  "beta",
  "billing",
  "blog",
  "cdn",
  "changelog",
  "community",
  "console",
  "contact",
  "dashboard",
  "demo",
  "dev",
  "docs",
  "download",
  "email",
  "feedback",
  "files",
  "ftp",
  "git",
  "grafana",
  "gramophone",
  "help",
  "home",
  "images",
  "imap",
  "invitation",
  "invite",
  "legal",
  "local",
  "localhost",
  "login",
  "logout",
  "mail",
  "media",
  "metrics",
  "monitoring",
  "mta-sts",
  "news",
  "ns1",
  "ns2",
  "oauth",
  "official",
  "organization",
  "organizations",
  "panel",
  "pay",
  "payments",
  "poker",
  "pop",
  "preview",
  "pricing",
  "privacy",
  "prod",
  "production",
  "register",
  "retro",
  "security",
  "shop",
  "signin",
  "signup",
  "smtp",
  "socket",
  "sso",
  "stage",
  "staging",
  "static",
  "status",
  "store",
  "storybook",
  "stream",
  "support",
  "team",
  "teams",
  "terms",
  "test",
  "uploads",
  "webmail",
  "websocket",
  "wpad",
  "www",
];

/** "retromachine-support" would look official as well. */
const PRODUCT_NAME_PATTERN = /^retro-?machin[ae]/;

export const isReservedOrganizationSlug = (slug: string): boolean =>
  RESERVED_ORGANIZATION_SLUGS.includes(slug) || PRODUCT_NAME_PATTERN.test(slug);

export const isOrganizationSlug = (slug: string): boolean =>
  slug.length >= MIN_ORGANIZATION_SLUG_LENGTH &&
  slug.length <= MAX_ORGANIZATION_SLUG_LENGTH &&
  SLUG_PATTERN.test(slug) &&
  !isReservedOrganizationSlug(slug);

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
