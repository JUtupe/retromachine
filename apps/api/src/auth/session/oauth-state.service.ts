import { Injectable } from "@nestjs/common";
import type { Request, Response } from "express";
import { PrismaService } from "../../prisma/prisma.service";
import { getOrganizationSlug } from "../../security/web-origins";
import {
  cookieOptions,
  GOOGLE_COOKIE_PATH,
  readCookie,
  STATE_COOKIE,
} from "./auth-cookies";
import { hashSecret, secret } from "./auth-session.service";

/** Passport hands it over to the controller as `request.authInfo.state`. */
export interface SignInInfo {
  organizationSlug: string | null;
}

@Injectable()
export class OAuthStateService {
  constructor(private readonly prisma: PrismaService) {}

  /** `returnTo` is the origin to go back to; anything unknown is ignored. */
  async begin(response: Response, returnTo?: unknown): Promise<string> {
    const state = secret();
    const binding = secret();
    const expires = new Date(Date.now() + 10 * 60 * 1000);
    await this.prisma.oAuthState.deleteMany({
      where: { expires_at: { lte: new Date() } },
    });
    await this.prisma.oAuthState.create({
      data: {
        hash: hashSecret(state),
        binding_hash: hashSecret(binding),
        expires_at: expires,
        organization_slug: await this.findOrganizationSlug(returnTo),
      },
    });
    response.cookie(STATE_COOKIE, binding, {
      ...cookieOptions(GOOGLE_COOKIE_PATH),
      expires,
    });
    return state;
  }

  private async findOrganizationSlug(origin: unknown): Promise<string | null> {
    const slug =
      typeof origin === "string" ? getOrganizationSlug(origin) : undefined;
    if (!slug) return null;
    const organization = await this.prisma.organization.findUnique({
      where: { slug },
      select: { slug: true },
    });
    return organization?.slug ?? null;
  }

  async consume(request: Request, state: unknown): Promise<boolean> {
    const binding = readCookie(request, STATE_COOKIE);
    if (
      typeof state !== "string" ||
      !/^[A-Za-z0-9_-]{43}$/.test(state) ||
      !binding ||
      !/^[A-Za-z0-9_-]{43}$/.test(binding)
    )
      return false;
    const result = await this.prisma.oAuthState.deleteMany({
      where: {
        hash: hashSecret(state),
        binding_hash: hashSecret(binding),
        expires_at: { gt: new Date() },
      },
    });
    return result.count === 1;
  }

  // GoogleGuard always passes an explicit state created by begin(), so Passport
  // never needs to generate one; refuse instead of issuing an unbound state.
  store(...args: unknown[]): void {
    const callback = args.at(-1) as (
      error: Error | null,
      state?: string,
    ) => void;
    callback(
      new Error("OAuth state must be created by OAuthStateService.begin"),
    );
  }

  // Passport calls verify BEFORE exchanging the authorization code.
  verify(
    request: Request,
    state: string,
    callback: (error: Error | null, ok?: boolean, info?: SignInInfo) => void,
  ): void {
    this.getSignInInfo(state)
      .then(async (info) =>
        callback(null, await this.consume(request, state), info),
      )
      .catch(() => callback(new Error("OAuth state verification failed")));
  }

  private async getSignInInfo(state: unknown): Promise<SignInInfo> {
    const record =
      typeof state === "string"
        ? await this.prisma.oAuthState.findUnique({
            where: { hash: hashSecret(state) },
            select: { organization_slug: true },
          })
        : null;
    return { organizationSlug: record?.organization_slug ?? null };
  }
}
