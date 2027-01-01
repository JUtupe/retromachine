/**
 * The app runs at the main address and at a subdomain of it for every
 * organization. The API is at the main address, so its host tells which one it is.
 */
const readMainHostname = (): string => {
  try {
    return new URL(process.env.RETRO_WEB_API_URL ?? "").hostname;
  } catch {
    return "";
  }
};

export const MAIN_HOSTNAME = readMainHostname();

export const isSubdomain = (hostname: string, main = MAIN_HOSTNAME): boolean =>
  main !== "" && hostname.endsWith(`.${main}`);

/** Whether the app is open at the address of an organization. */
export const isOrganizationAddress = (): boolean =>
  isSubdomain(window.location.hostname);

/** The origin to report: the name of an organization must not leave the app. */
export const getMainOrigin = ({
  origin,
  hostname,
}: Pick<Location, "origin" | "hostname">): string =>
  isSubdomain(hostname) ? origin.replace(hostname, MAIN_HOSTNAME) : origin;
