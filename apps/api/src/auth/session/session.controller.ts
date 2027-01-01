import { Controller, ForbiddenException, Post, Req, Res } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { SENSITIVE_THROTTLE } from "../../security/http-throttler.guard";
import { isWebOrigin } from "../../security/web-origins";
import {
  AUTH_COOKIE_PATH,
  cookieOptions,
  REFRESH_COOKIE,
  readCookie,
  setRefreshCookie,
} from "./auth-cookies";
import { AuthSessionService } from "./auth-session.service";

const assertBrowserRequest = ({ headers }: Request) => {
  if (
    !headers.origin ||
    !isWebOrigin(headers.origin) ||
    headers["x-requested-with"] !== "Retromachina"
  )
    throw new ForbiddenException();
};

@Throttle(SENSITIVE_THROTTLE)
@Controller("auth")
export class SessionController {
  constructor(private readonly sessions: AuthSessionService) {}
  @Post("refresh")
  async refresh(@Req() request: Request, @Res() response: Response) {
    assertBrowserRequest(request);
    const session = await this.sessions.refresh(
      readCookie(request, REFRESH_COOKIE),
    );
    // Without a new token, the browser has just got one in another tab.
    if (session.refresh_token) {
      setRefreshCookie(
        response,
        session.refresh_token,
        session.session_expires_at,
      );
    }
    response.setHeader("Cache-Control", "no-store");
    return response.json({
      access_token: session.access_token,
      expires_at: session.expires_at,
    });
  }
  @Post("logout")
  async logout(@Req() request: Request, @Res() response: Response) {
    assertBrowserRequest(request);
    await this.sessions.logout(readCookie(request, REFRESH_COOKIE));
    response.clearCookie(REFRESH_COOKIE, cookieOptions(AUTH_COOKIE_PATH));
    return response.status(204).send();
  }
}
