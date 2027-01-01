import { randomUUID as uuid } from "node:crypto";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  type Prisma,
  ReflectionCard,
  Role,
  Team,
} from "generated/prisma/client";
import { DEFAULT_LANGUAGE, type Language } from "shared/model/language";
import { ReflectionCardRequest } from "shared/model/team/reflectionCard.request";
import {
  EditTeamInviteRequest,
  EditTeamRequest,
  MoveTeamToOrganizationRequest,
  TeamRequest,
  TeamUserRequest,
} from "shared/model/team/team.request";
import { normalizeEmail } from "shared/model/user/email";
import { JWTUser } from "src/auth/jwt/JWTUser";
import { PrismaService } from "src/prisma/prisma.service";
import {
  assertOrganizationMember,
  joinOrganization,
  joinTeam,
  lockOrganization,
  lockTeam,
} from "../organization/membership";
import { organizationConflict } from "../organization/organization-conflict";
import { RetroGateway } from "../retro/application/retro.gateway";
import { TeamSocketAccessService } from "../security/team-socket-access.service";
import { DEFAULT_COLUMN_NAMES } from "./default-board";
import { assertTeamSlugIsFree, findFreeTeamSlug } from "./team-slug";

const slugWithoutOrganization = () =>
  new BadRequestException("Only teams of an organization have a slug");

@Injectable()
export class TeamService {
  constructor(
    private prismaService: PrismaService,
    private retroGateway: RetroGateway,
    private teamSocketAccessService: TeamSocketAccessService,
  ) {}

  async createTeam(user: JWTUser, createTeamDto: TeamRequest): Promise<Team> {
    return this.prismaService.$transaction(async (tx) => {
      const team = await tx.team.create({
        data: {
          name: createTeamDto.name,
          invite_key: createTeamDto.invite_key,
          ...(await this.getNewTeamPlace(tx, user, createTeamDto)),
        },
      });

      await tx.teamUsers.create({
        data: {
          team_id: team.id,
          user_id: user.id,
          role: "OWNER",
        },
      });

      await this.createTeamBoard(tx, team.id, createTeamDto.language);

      return team;
    });
  }

  async editTeam(
    user: JWTUser,
    team: Team,
    editTeamDto: EditTeamRequest,
  ): Promise<Team> {
    const { slug } = editTeamDto;
    return this.prismaService.$transaction(async (tx) => {
      if (slug !== undefined && slug !== team.slug) {
        if (!team.organization_id) throw slugWithoutOrganization();
        await lockOrganization(tx, team.organization_id);
        await assertTeamSlugIsFree(tx, team.organization_id, slug);
      }

      return tx.team.update({
        where: {
          id: team.id,
          // A slug is only valid in the organization it was checked in.
          ...(slug !== undefined
            ? { organization_id: team.organization_id }
            : {}),
        },
        data: {
          name: editTeamDto.name,
          invite_key: editTeamDto.invite_key || null,
          slug,
        },
      });
    });
  }

  /**
   * Moves a team, with everybody in it, to the organization of its owner. All
   * or nothing: one member of another organization stops the whole move.
   */
  async moveToOrganization(
    caller: JWTUser,
    teamId: string,
    request: MoveTeamToOrganizationRequest,
  ): Promise<Team> {
    const callerMembership = await this.getAuthorizedManager(caller, teamId);
    if (callerMembership.role !== Role.OWNER) {
      throw new ForbiddenException("Only an owner can move the team");
    }
    const organizationId = caller.organization_id;
    if (!organizationId) throw organizationConflict("no_organization");

    return this.prismaService.$transaction(async (tx) => {
      await lockOrganization(tx, organizationId);
      await assertOrganizationMember(tx, organizationId, caller.id);
      await lockTeam(tx, teamId);

      const team = await tx.team.findUniqueOrThrow({
        where: { id: teamId },
        include: { TeamUser: { include: { User: true } } },
      });
      if (team.organization_id) {
        throw organizationConflict("team_in_organization");
      }

      const members = team.TeamUser.flatMap(({ User }) => User ?? []);
      const conflicting = members.filter(
        ({ organization_id }) =>
          organization_id !== null && organization_id !== organizationId,
      );
      if (conflicting.length > 0) {
        throw organizationConflict(
          "members_in_other_organization",
          conflicting.map(({ email }) => email),
        );
      }
      // One by one and always in the same order, so that two moves with common
      // members cannot wait for each other.
      const memberIds = members.map(({ id }) => id).sort();
      for (const id of memberIds)
        await joinOrganization(tx, organizationId, id);

      return tx.team.update({
        where: { id: teamId },
        data: {
          organization_id: organizationId,
          slug: await this.getNewTeamSlug(tx, organizationId, {
            name: team.name,
            slug: request.slug,
          }),
        },
      });
    });
  }

  async putTeamMember(
    caller: JWTUser,
    teamId: string,
    requestUser: TeamUserRequest,
  ): Promise<void> {
    const callerMembership = await this.getAuthorizedManager(caller, teamId);
    this.validateRole(requestUser.role);
    const email = this.parseEmail(requestUser.email);

    const user = await this.prismaService.user.findFirst({
      where: {
        email,
      },
      include: {
        TeamUsers: {
          where: {
            team_id: teamId,
          },
        },
      },
    });

    if (user) {
      if (user.TeamUsers.length > 0) {
        const targetMembership = user.TeamUsers[0];
        this.assertCanManageMember(
          callerMembership.role,
          caller.id,
          user.id,
          targetMembership.role,
          requestUser.role,
        );

        // Repeating an existing role is an idempotent no-op. This preserves
        // compatibility with clients that submit the selected role unchanged.
        if (targetMembership.role === requestUser.role) {
          return;
        }

        await this.prismaService.teamUsers.update({
          where: {
            team_id_user_id: {
              team_id: teamId,
              user_id: user.id,
            },
          },
          data: {
            role: requestUser.role,
          },
        });
        this.teamSocketAccessService.revokeUser(teamId, user.id);

        return;
      }
    }

    // Nobody gets into a team without agreeing to it. An existing account gets
    // an invitation as well, and the caller is not told that it exists.
    const invitation = await this.prismaService.invite.findFirst({
      where: {
        email,
        team_id: teamId,
      },
    });

    this.assertCanGrantRole(callerMembership.role, requestUser.role);

    // update existing invitation
    if (invitation) {
      if (invitation.role === Role.OWNER) {
        throw new ForbiddenException("Cannot modify an owner invitation");
      }
      await this.prismaService.invite.update({
        where: {
          id: invitation.id,
        },
        data: {
          role: requestUser.role,
          from: caller.id,
        },
      });

      return;
    }

    // create new invitation
    await this.prismaService.invite.create({
      data: {
        email,
        team_id: teamId,
        from: caller.id,
        role: requestUser.role,
      },
    });
  }

  async deleteTeamMember(
    caller: JWTUser,
    teamId: string,
    requestedEmail: string,
  ): Promise<void> {
    const email = this.parseEmail(requestedEmail);
    const callerMembership = await this.getAuthorizedManager(caller, teamId);
    const team = await this.prismaService.team.findUniqueOrThrow({
      where: {
        id: teamId,
      },
      include: {
        TeamUser: {
          include: {
            User: true,
          },
        },
        Invite: true,
      },
    });

    const users = team.TeamUser.flatMap((tu) => tu.User ?? []);
    const invites = team.Invite;

    const memberToRemove = users.find((u) => u.email === email);
    if (memberToRemove) {
      const targetMembership = team.TeamUser.find(
        (membership) => membership.user_id === memberToRemove.id,
      );
      if (targetMembership?.role === Role.OWNER) {
        throw new ForbiddenException("Cannot remove an owner");
      }
      if (memberToRemove.id === caller.id) {
        throw new ForbiddenException("Cannot remove yourself from the team");
      }
      this.assertCanManageMember(
        callerMembership.role,
        caller.id,
        memberToRemove.id,
        targetMembership?.role,
      );

      await this.removeUserFromTeam(memberToRemove.id, team.id);
    }

    const inviteToRemove = invites.find((i) => i.email === email);
    if (inviteToRemove) {
      if (inviteToRemove.role === Role.OWNER) {
        throw new ForbiddenException("Cannot remove an owner invitation");
      }
      await this.prismaService.invite.delete({
        where: {
          id: inviteToRemove.id,
        },
      });
    }
  }

  async removeUserFromTeam(userId: string, teamId: string) {
    await this.prismaService.teamUsers.delete({
      where: {
        team_id_user_id: {
          team_id: teamId,
          user_id: userId,
        },
      },
    });
    this.teamSocketAccessService.revokeUser(teamId, userId);
    await this.unassignUserFromTasks(userId, teamId);

    await this.retroGateway.handleTeamUserRemoved(teamId, userId);
  }

  async editTeamInviteKey(
    team: Team,
    request: EditTeamInviteRequest,
  ): Promise<Team> {
    return this.prismaService.team.update({
      where: {
        id: team.id,
      },
      data: {
        invite_key: request.invite_key || null,
      },
    });
  }

  /** Accepts an invitation sent to the address of the user. */
  async acceptInvite(user: JWTUser, inviteId: string): Promise<void> {
    // An unconfirmed address may belong to somebody else.
    if (!user.email_verified) throw new NotFoundException();

    const joinedTeamId = await this.prismaService.$transaction(async (tx) => {
      // First, so that an invitation works once and with its current role.
      const { team_id: teamId, role } = await tx.invite.delete({
        where: { id: inviteId, email: user.email },
      });
      const memberships = await tx.teamUsers.count({
        where: { team_id: teamId, user_id: user.id },
      });
      if (memberships > 0) return null;

      await joinTeam(tx, { teamId, userId: user.id, role });
      return teamId;
    });

    if (joinedTeamId) {
      await this.retroGateway.handleTeamUserAdded(joinedTeamId, user.id);
    }
  }

  async declineInvite(user: JWTUser, inviteId: string): Promise<void> {
    if (!user.email_verified) throw new NotFoundException();

    await this.prismaService.invite.delete({
      where: { id: inviteId, email: user.email },
    });
  }

  async addUserToTeam(userId: string, teamId: string, role: Role) {
    await this.prismaService.$transaction((tx) =>
      joinTeam(tx, { teamId, userId, role }),
    );

    await this.retroGateway.handleTeamUserAdded(teamId, userId);
  }

  async deleteTeam(teamId: string) {
    await this.prismaService.team.delete({
      where: {
        id: teamId,
      },
    });
    this.teamSocketAccessService.revokeTeam(teamId);

    await this.retroGateway.handleTeamDeleted(teamId);
  }

  async createReflectionCard(
    teamId: string,
    userId: string,
    request: ReflectionCardRequest,
  ): Promise<ReflectionCard> {
    return this.prismaService.reflectionCard.create({
      data: {
        team_id: teamId,
        user_id: userId,
        text: request.text,
      },
    });
  }

  async editReflectionCard(
    reflectionCardId: string,
    teamId: string,
    userId: string,
    request: ReflectionCardRequest,
  ): Promise<ReflectionCard> {
    const result = await this.prismaService.reflectionCard.updateMany({
      where: {
        id: reflectionCardId,
        team_id: teamId,
        user_id: userId,
      },
      data: {
        text: request.text,
      },
    });
    if (result.count === 0) {
      throw new NotFoundException("Reflection card not found");
    }

    return this.prismaService.reflectionCard.findFirstOrThrow({
      where: {
        id: reflectionCardId,
        team_id: teamId,
        user_id: userId,
      },
    });
  }

  async deleteReflectionCard(
    reflectionCardId: string,
    teamId: string,
    userId: string,
  ): Promise<void> {
    const result = await this.prismaService.reflectionCard.deleteMany({
      where: {
        id: reflectionCardId,
        team_id: teamId,
        user_id: userId,
      },
    });
    if (result.count === 0) {
      throw new NotFoundException("Reflection card not found");
    }
  }

  private async getAuthorizedManager(caller: JWTUser, teamId: string) {
    const membership = await this.prismaService.teamUsers.findUnique({
      where: {
        team_id_user_id: {
          team_id: teamId,
          user_id: caller.id,
        },
      },
    });

    if (
      !membership ||
      (membership.role !== Role.ADMIN && membership.role !== Role.OWNER)
    ) {
      throw new ForbiddenException("Insufficient team permissions");
    }

    return membership;
  }

  private validateRole(role: unknown): asserts role is Role {
    if (!Object.values(Role).includes(role as Role)) {
      throw new BadRequestException("Invalid team member role");
    }
  }

  private parseEmail(email: unknown): string {
    const normalized = typeof email === "string" ? normalizeEmail(email) : "";
    if (normalized.length === 0) {
      throw new BadRequestException("Invalid team member email");
    }
    return normalized;
  }

  private assertCanGrantRole(callerRole: Role, targetRole: Role) {
    if (targetRole === Role.OWNER) {
      throw new ForbiddenException("Cannot grant owner role");
    }
    if (
      callerRole === Role.ADMIN &&
      targetRole !== Role.USER &&
      targetRole !== Role.ADMIN
    ) {
      throw new ForbiddenException("Insufficient team permissions");
    }
  }

  private assertCanManageMember(
    callerRole: Role,
    callerId: string,
    targetId: string,
    currentTargetRole: Role | undefined,
    requestedRole?: Role,
  ) {
    if (currentTargetRole === Role.OWNER) {
      if (requestedRole === Role.OWNER) {
        return;
      }
      throw new ForbiddenException("Cannot modify an owner");
    }
    if (callerId === targetId && requestedRole !== currentTargetRole) {
      throw new ForbiddenException("Cannot modify your own role");
    }
    if (callerRole !== Role.OWNER && callerRole !== Role.ADMIN) {
      throw new ForbiddenException("Insufficient team permissions");
    }
    if (requestedRole !== undefined) {
      this.assertCanGrantRole(callerRole, requestedRole);
    }
  }

  /** A new team goes to the organization of its creator, if there is one. */
  private async getNewTeamPlace(
    tx: Prisma.TransactionClient,
    creator: JWTUser,
    request: TeamRequest,
  ) {
    const organizationId = creator.organization_id;
    if (!organizationId) {
      if (request.slug !== undefined) throw slugWithoutOrganization();
      return {};
    }

    await lockOrganization(tx, organizationId);
    await assertOrganizationMember(tx, organizationId, creator.id);
    return {
      organization_id: organizationId,
      slug: await this.getNewTeamSlug(tx, organizationId, request),
    };
  }

  private async getNewTeamSlug(
    tx: Prisma.TransactionClient,
    organizationId: string,
    { name, slug }: { name: string; slug?: string },
  ): Promise<string> {
    if (slug === undefined) return findFreeTeamSlug(tx, organizationId, name);
    await assertTeamSlugIsFree(tx, organizationId, slug);
    return slug;
  }

  private async createTeamBoard(
    tx: Prisma.TransactionClient,
    teamId: string,
    language: Language = DEFAULT_LANGUAGE,
  ) {
    const columns = DEFAULT_COLUMN_NAMES[language].map((name, order) => ({
      id: uuid(),
      name,
      order,
    }));

    await tx.board.create({
      data: {
        team_id: teamId,
        default_column_id: columns[0].id,
        BoardColumns: {
          create: columns,
        },
      },
    });
  }

  private async unassignUserFromTasks(userId: string, teamId: string) {
    await this.prismaService.task.updateMany({
      where: {
        team_id: teamId,
        owner_id: userId,
      },
      data: {
        owner_id: null,
      },
    });
  }
}
