import { ForbiddenError, subject } from "@casl/ability";
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { Team } from "generated/prisma/client";
import {
  InviteResponse,
  ReceivedInviteResponse,
} from "shared/model/invite/Invite.response";
import { JWTUser } from "src/auth/jwt/JWTUser";
import { JwtGuard } from "src/auth/jwt/jwt.guard";
import { User } from "src/auth/jwt/jwtuser.decorator";
import { AuthAbilityFactory } from "../auth/auth.ability";
import { withLogoId } from "../organization/organization-logo";
import { PrismaService } from "../prisma/prisma.service";
import { TeamService } from "../team/team.service";
import {
  toInviteResponse,
  toReceivedInviteResponse,
} from "./invites.converter";

@Controller("invites")
export class InvitesController {
  constructor(
    private prismaService: PrismaService,
    private abilityFactory: AuthAbilityFactory,
    private teamService: TeamService,
  ) {}

  @Get()
  @UseGuards(JwtGuard)
  async getInvites(
    @User() user: JWTUser,
    @Query("team_id") teamId: string,
  ): Promise<InviteResponse[]> {
    if (!teamId || teamId.trim().length === 0) throw new NotFoundException();

    const team: Team = await this.prismaService.team.findUniqueOrThrow({
      where: {
        id: teamId,
      },
    });
    const ability = this.abilityFactory.create(user);

    ForbiddenError.from(ability).throwUnlessCan("read", subject("Team", team));

    const invites = await this.prismaService.invite.findMany({
      where: {
        team_id: teamId,
      },
      orderBy: { email: "asc" },
    });

    return invites.map(toInviteResponse);
  }

  /** Invitations that wait for the decision of the signed-in user. */
  @Get("@me")
  @UseGuards(JwtGuard)
  async getReceivedInvites(
    @User() user: JWTUser,
  ): Promise<ReceivedInviteResponse[]> {
    // An unconfirmed address may belong to somebody else.
    if (!user.email_verified) return [];

    const invites = await this.prismaService.invite.findMany({
      where: {
        email: user.email,
      },
      include: {
        Team: { include: { Organization: { include: withLogoId } } },
        User: true,
      },
      orderBy: [{ created_at: "asc" }, { id: "asc" }],
    });

    return invites.flatMap((invite) => toReceivedInviteResponse(invite) ?? []);
  }

  @Post(":id/accept")
  @HttpCode(204)
  @UseGuards(JwtGuard)
  async acceptInvite(
    @User() user: JWTUser,
    @Param("id") id: string,
  ): Promise<void> {
    await this.teamService.acceptInvite(user, id);
  }

  @Delete(":id")
  @HttpCode(204)
  @UseGuards(JwtGuard)
  async declineInvite(
    @User() user: JWTUser,
    @Param("id") id: string,
  ): Promise<void> {
    await this.teamService.declineInvite(user, id);
  }
}
