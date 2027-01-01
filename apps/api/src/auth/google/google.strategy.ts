import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-google-oauth20";
import type { StateStore } from "passport-oauth2";
import { requireEnv } from "../../common/env";
import { OAuthStateService } from "../session/oauth-state.service";
import type { GoogleUser } from "./GoogleUser";

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy) {
  constructor(states: OAuthStateService) {
    super({
      clientID: requireEnv("GOOGLE_CLIENT_ID"),
      clientSecret: requireEnv("GOOGLE_SECRET"),
      callbackURL: requireEnv("CALLBACK_URL"),
      // Structurally compatible; only verify() is used (see OAuthStateService).
      store: states as unknown as StateStore,
      scope: ["email", "profile"],
    });
  }

  // Nest passes the result on. Calling Passport's callback here as well would
  // report the sign-in twice and lose what the state store has added to it.
  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: any,
  ): Promise<GoogleUser> {
    const { id, name, emails, photos } = profile;
    return {
      id,
      email: emails[0].value,
      emailVerified:
        emails[0].verified === true || profile._json?.email_verified === true,
      firstName: name.givenName,
      lastName: name.familyName,
      picture: photos[0].value,
    };
  }
}
