import { ForbiddenError, subject } from "@casl/ability";
import {
  Controller,
  Get,
  NotFoundException,
  Query,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import {
  UserInTeamResponse,
  UserWithTeamsResponse,
} from "shared/model/user/user.response";
import { JWTUser } from "src/auth/jwt/JWTUser";
import { JwtGuard } from "src/auth/jwt/jwt.guard";
import { User } from "src/auth/jwt/jwtuser.decorator";
import { AuthAbilityFactory } from "../../auth/auth.ability";
import { toOrganizationResponse } from "../../organization/application/organization.converter";
import { isOrganizationCreationEnabled } from "../../organization/organization-creation";
import { withLogoId } from "../../organization/organization-logo";
import { PrismaService } from "../../prisma/prisma.service";
import { getUserWebOrigin } from "../../security/web-origins";
import { toTeamResponse } from "../../team/application/team.converter";
import { toUserInTeamResponse, toUserResponse } from "./user.converter";

@Controller("users")
export class UserController {
  constructor(
    private prismaService: PrismaService,
    private abilityFactory: AuthAbilityFactory,
  ) {}

  @Get("@me")
  @UseGuards(JwtGuard)
  async getUser(@User() user: JWTUser): Promise<UserWithTeamsResponse> {
    const userWithTeams = await this.prismaService.user.findUnique({
      where: {
        google_id: user.google_id,
      },
      include: {
        Organization: { include: withLogoId },
        TeamUsers: {
          include: {
            Team: true,
          },
          orderBy: { team_id: "asc" },
        },
      },
    });

    if (!userWithTeams) throw new UnauthorizedException();

    const teams = userWithTeams.TeamUsers.flatMap(({ Team, role }) =>
      Team ? { Team, role } : [],
    ).map(async ({ Team, role }) => {
      const team = await toTeamResponse(Team, {
        includeInviteKey: role === "OWNER" || role === "ADMIN",
      });
      return { ...team, role };
    });

    return {
      ...toUserResponse(userWithTeams),
      organization:
        userWithTeams.Organization && userWithTeams.organization_role
          ? {
              ...toOrganizationResponse(userWithTeams.Organization),
              role: userWithTeams.organization_role,
            }
          : null,
      can_create_organization:
        isOrganizationCreationEnabled() && !userWithTeams.organization_id,
      web_origin: getUserWebOrigin(userWithTeams.Organization?.slug),
      teams: await Promise.all(teams),
    };
  }

  @Get("")
  @UseGuards(JwtGuard)
  async getUsers(
    @User() user: JWTUser,
    @Query("team_id") teamId: string,
  ): Promise<UserInTeamResponse[]> {
    if (!teamId || teamId.trim().length === 0) throw new NotFoundException();
    const team = await this.prismaService.team.findUnique({
      where: {
        id: teamId,
      },
      include: {
        TeamUser: {
          include: {
            User: true,
          },
          orderBy: { user_id: "asc" },
        },
      },
    });
    if (!team) throw new NotFoundException("Team not found");

    const ability = this.abilityFactory.create(user);

    ForbiddenError.from(ability).throwUnlessCan("read", subject("Team", team));

    return team.TeamUser.flatMap((teamUser) =>
      teamUser.User ? toUserInTeamResponse(teamUser.User, teamUser.role) : [],
    );
  }
}
