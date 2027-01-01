import { ConflictException, Injectable } from "@nestjs/common";
import type { Invite } from "generated/prisma/client";
import { normalizeEmail } from "shared/model/user/email";
import { PrismaService } from "src/prisma/prisma.service";
import { joinTeam } from "../organization/membership";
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
            // The oldest invitation decides about the organization.
            orderBy: [{ created_at: "asc" }, { id: "asc" }],
          })
        : [];

      for (const invite of invites) {
        await this.acceptInvite(queryUser.id, invite);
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

  private async acceptInvite(userId: string, invite: Invite) {
    try {
      await this.prismaService.$transaction(async (tx) => {
        await joinTeam(tx, {
          teamId: invite.team_id,
          userId,
          role: invite.role,
        });
        await tx.invite.delete({ where: { id: invite.id } });
      });
    } catch (error) {
      // An invitation to a second organization must not stop the sign-in. It
      // stays, so the people who sent it can see that nobody accepted it.
      if (!(error instanceof ConflictException)) throw error;
    }
  }
}
