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

    const isNewUser = !queryUser;
    if (!queryUser) {
      const email = normalizeEmail(user.email);
      queryUser = await this.prismaService.user.create({
        data: {
          nick,
          email,
          avatar_link: user.picture,
          google_id: user.id,
        },
      });

      // Only a verified Google address proves ownership of an invited email.
      const invites = user.emailVerified
        ? await this.prismaService.invite.findMany({
            where: {
              email,
            },
          })
        : [];

      for (const invite of invites) {
        await this.prismaService.teamUsers.create({
          data: {
            team_id: invite.team_id,
            user_id: queryUser.id,
            role: invite.role,
          },
        });

        await this.prismaService.invite.delete({
          where: {
            id: invite.id,
          },
        });
      }
    } else {
      queryUser = await this.prismaService.user.update({
        where: {
          id: queryUser.id,
        },
        data: {
          nick,
          avatar_link: user.picture,
        },
      });
    }

    const session = await this.sessions.create(queryUser);
    return { ...session, is_new_user: isNewUser };
  }
}
