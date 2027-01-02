import { isOrganizationSlug } from "shared/model/slug";
import { webOrigin } from "../auth/session/auth-cookies";

/**
 * The web app is served from the origin of CALLBACK_URL and from a subdomain of
 * it for every organization: `https://<slug>.retromachine.eu`.
 */

/** Undefined for the main address and for anything that is not ours. */
export const getOrganizationSlug = (origin: string): string | undefined => {
  const main = new URL(webOrigin());
  // Compared as a whole below, so a path, a port or `user@` cannot slip in.
  const slug = origin
    .slice(`${main.protocol}//`.length)
    .split(`.${main.host}`)[0];
  return origin === getOrganizationOrigin(slug) && isOrganizationSlug(slug)
    ? slug
    : undefined;
};

export const getOrganizationOrigin = (slug: string): string => {
  const main = new URL(webOrigin());
  return `${main.protocol}//${slug}.${main.host}`;
};

/**
 * Whether the browser may send requests with the session from this origin. The
 * organization does not have to exist, but a reserved subdomain is refused:
 * something else than the app may run there.
 */
export const isWebOrigin = (origin: string): boolean =>
  origin === webOrigin() || getOrganizationSlug(origin) !== undefined;

/**
 * Where a member of the organization, or a user without one, opens the app. Null
 * until the subdomains are turned on, which has to wait for the DNS record, the
 * certificate and the web server.
 */
export const getUserWebOrigin = (
  organizationSlug: string | undefined,
): string | null => {
  if (process.env.ORGANIZATION_SUBDOMAINS_ENABLED !== "true") return null;
  // An address reserved after it was taken would be refused above.
  return organizationSlug && isOrganizationSlug(organizationSlug)
    ? getOrganizationOrigin(organizationSlug)
    : webOrigin();
};
