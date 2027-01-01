import { isWebOrigin } from "./web-origins";

type OriginCallback = (error: Error | null, allow?: boolean) => void;

/**
 * CORS settings of the HTTP API and of all Socket.IO gateways: only the web app
 * (see web-origins.ts) may call them from a browser. Requests without an Origin
 * header (non-browser clients, tests) are allowed, because every one still has
 * to present a valid access token.
 */
export const webCors = {
  origin: (origin: string | undefined, callback: OriginCallback) => {
    if (!origin) return callback(null, true);
    try {
      callback(null, isWebOrigin(origin));
    } catch {
      callback(null, false);
    }
  },
};
