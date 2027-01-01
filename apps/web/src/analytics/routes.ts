import { matchPath } from "react-router";

/**
 * Screens reported to analytics. Keep in sync with AppRouter: only these
 * templates leave the browser, never the real path with ids or invite keys.
 * First match wins, so literal segments go before parameters.
 */
const TRACKED_ROUTES = [
  "/",
  "/about",
  "/signin",
  "/loading",
  "/privacy",
  "/gramophone",
  "/404",
  "/organization",
  "/organization/create",
  "/team/create",
  "/team/:teamId/edit",
  "/team/:teamId/archive",
  "/team/:teamId/board",
  "/team/:teamId/board/edit",
  "/:teamId/poker",
  "/invitation/:inviteKey",
  "/retro/create",
  "/retro/:retroId",
  "/retro/:retroId/warmup",
  "/retro/:retroId/reflection",
  "/retro/:retroId/group",
  "/retro/:retroId/vote",
  "/retro/:retroId/discuss",
  "/retro/:retroId/summary",
] as const;

const UNKNOWN_ROUTE = "/404";

/** "/" for guests. */
export const LANDING_SCREEN = "/" satisfies Screen;
/** "/" for signed-in users, which shows their teams. Not a real address. */
export const HOME_SCREEN = "/home" satisfies Screen;

/** What is reported as the address of a page; never the real path. */
export type Screen = (typeof TRACKED_ROUTES)[number] | "/home";

export const toRouteTemplate = (pathname: string): Screen =>
  TRACKED_ROUTES.find((route) => matchPath(route, pathname)) ?? UNKNOWN_ROUTE;
