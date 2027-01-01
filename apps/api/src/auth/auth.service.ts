import { Injectable } from "@nestjs/common";
import { normalizeEmail } from "shared/model/user/email";
import { PrismaService } from "src/prisma/prisma.service";
import { GoogleUser } from "./google/GoogleUser";
import { AuthSessionService } from "./session/auth-session.service";

@Injectable()
export class AuthService {
  constructor(
    private sessions: AuthSessionService,
    private prismaService: PrismaService,
  ) {}

  async googleAuth(user: GoogleUser) {
    const nick = `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}`;
    let queryUser = await this.prismaService.user.findFirst({
      where: {
        google_id: user.id,
      },
    });

    const email = normalizeEmail(user.email);
    const isNewUser = !queryUser;
    if (!queryUser) {
      queryUser = await this.prismaService.user.create({
        data: {
          nick,
          email,
          email_verified: user.emailVerified,
          avatar_link: user.picture,
          google_id: user.id,
        },
      });
    } else {
      queryUser = await this.prismaService.user.update({
        where: {
          id: queryUser.id,
        },
        data: {
          nick,
          avatar_link: user.picture,
          // The saved address stays when it changes at Google, so what Google
          // says about the new one does not apply to it.
          email_verified: user.emailVerified && email === queryUser.email,
        },
      });
    }

    const session = await this.sessions.create(queryUser);
    return { ...session, is_new_user: isNewUser };
  }
}
