import { Controller, Get, Request, Response, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Response as ExpressResponse } from "express";
import type { LoginResponse } from "shared/model/auth/auth.interface";
import { User } from "src/auth/jwt/jwtuser.decorator";
import { SENSITIVE_THROTTLE } from "../security/http-throttler.guard";
import { getOrganizationOrigin } from "../security/web-origins";
import { AuthService } from "./auth.service";
import { GoogleUser } from "./google/GoogleUser";
import { GoogleGuard } from "./google/google.guard";
import {
  cookieOptions,
  GOOGLE_COOKIE_PATH,
  STATE_COOKIE,
  setRefreshCookie,
} from "./session/auth-cookies";
import type { SignInInfo } from "./session/oauth-state.service";

@Throttle(SENSITIVE_THROTTLE)
@Controller("google")
export class AuthController {
  constructor(private authService: AuthService) {}

  @UseGuards(GoogleGuard)
  @Get("redirect")
  async googleAuth() {}

  @UseGuards(GoogleGuard)
  @Get("login")
  async googleLogin(
    @User() user: GoogleUser,
    @Response() response: ExpressResponse,
    @Request() request: { authInfo?: { state?: SignInInfo } },
  ) {
    const organizationSlug = request.authInfo?.state?.organizationSlug;
    const session = await this.authService.googleAuth(user);
    setRefreshCookie(
      response,
      session.refresh_token,
      session.session_expires_at,
    );
    response.clearCookie(STATE_COOKIE, cookieOptions(GOOGLE_COOKIE_PATH));
    response.setHeader("Cache-Control", "no-store");

    response.status(200);
    return response.json({
      access_token: session.access_token,
      expires_at: session.expires_at,
      is_new_user: session.is_new_user,
      return_to: organizationSlug
        ? getOrganizationOrigin(organizationSlug)
        : null,
    } satisfies LoginResponse);
  }
}
