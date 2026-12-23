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
];

const UNKNOWN_ROUTE = "/404";

export const toRouteTemplate = (pathname: string): string =>
  TRACKED_ROUTES.find((route) => matchPath(route, pathname)) ?? UNKNOWN_ROUTE;
