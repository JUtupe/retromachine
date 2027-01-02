import { randomUUID } from "node:crypto";
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/client";
import { type Prisma, Role, type TeamUsers } from "generated/prisma/client";
import type { OrganizationRequest } from "shared/model/organization/organization.request";
import { PrismaService } from "src/prisma/prisma.service";
import { RetroGateway } from "../retro/application/retro.gateway";
import { TeamSocketAccessService } from "../security/team-socket-access.service";
import { lockOrganization } from "./membership";
import { organizationConflict } from "./organization-conflict";
import { type OrganizationWithLogoId, withLogoId } from "./organization-logo";

@Injectable()
export class OrganizationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly retroGateway: RetroGateway,
    private readonly teamSocketAccess: TeamSocketAccessService,
  ) {}

  async create(
    userId: string,
    { name, slug }: OrganizationRequest,
  ): Promise<OrganizationWithLogoId> {
    return refuseTakenSlug(
      this.prisma.$transaction(async (tx) => {
        const organization = await tx.organization.create({
          data: { name, slug },
          include: withLogoId,
        });
        const owner = await tx.user.updateMany({
          where: { id: userId, organization_id: null },
          data: {
            organization_id: organization.id,
            organization_role: Role.OWNER,
          },
        });
        if (owner.count === 0) {
          throw organizationConflict("in_other_organization");
        }
        return organization;
      }),
    );
  }

  async edit(
    id: string,
    { name, slug }: OrganizationRequest,
  ): Promise<OrganizationWithLogoId> {
    return refuseTakenSlug(
      this.prisma.organization.update({
        where: { id },
        data: { name, slug },
        include: withLogoId,
      }),
    );
  }

  /** The image must have passed `isLogoPng`. */
  async setLogo(id: string, png: Buffer): Promise<void> {
    const logo = { id: randomUUID(), image: new Uint8Array(png) };
    await this.prisma.organizationLogo.upsert({
      where: { organization_id: id },
      create: { ...logo, organization_id: id },
      update: logo,
    });
  }

  async removeLogo(id: string): Promise<void> {
    await this.prisma.organizationLogo.deleteMany({
      where: { organization_id: id },
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockOrganization(tx, id);
      await tx.team.updateMany({
        where: { organization_id: id },
        data: { organization_id: null, slug: null },
      });
      await tx.user.updateMany({
        where: { organization_id: id },
        data: { organization_id: null, organization_role: null },
      });
      await tx.organization.delete({ where: { id } });
    });
  }

  async setMemberRole(
    callerId: string,
    id: string,
    userId: string,
    role: Role,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockOrganization(tx, id);
      const callerRole = await getRole(tx, id, callerId);
      const currentRole = await getRole(tx, id, userId);
      assertCanManage(callerRole, currentRole);
      assertCanManage(callerRole, role);
      if (role !== Role.OWNER) await assertOwnerRemains(tx, id, userId);

      await tx.user.update({
        where: { id: userId, organization_id: id },
        data: { organization_role: role },
      });
    });
  }

  /** Removes the member from all teams of the organization as well. */
  async removeMember(
    callerId: string,
    id: string,
    userId: string,
  ): Promise<void> {
    const { teamIds, newOwners } = await this.prisma.$transaction(
      async (tx) => {
        await lockOrganization(tx, id);
        const role = await getRole(tx, id, userId);
        if (callerId !== userId) {
          assertCanManage(await getRole(tx, id, callerId), role);
        }
        await assertOwnerRemains(tx, id, userId);

        // First, because it locks the user: see joinOrganization.
        await tx.user.update({
          where: { id: userId, organization_id: id },
          data: { organization_id: null, organization_role: null },
        });

        const teams = await tx.team.findMany({
          where: {
            organization_id: id,
            TeamUser: { some: { user_id: userId } },
          },
          include: { TeamUser: { orderBy: { user_id: "asc" } } },
        });
        const teamIds = teams.map((team) => team.id);
        const newOwners = teams.flatMap(
          ({ TeamUser }) => findNewOwner(TeamUser, userId) ?? [],
        );
        if (newOwners.length > 0) {
          await tx.teamUsers.updateMany({
            where: {
              OR: newOwners.map(({ team_id, user_id }) => ({
                team_id,
                user_id,
              })),
            },
            data: { role: Role.OWNER },
          });
        }
        await tx.teamUsers.deleteMany({
          where: { user_id: userId, team_id: { in: teamIds } },
        });
        await tx.task.updateMany({
          where: { owner_id: userId, team_id: { in: teamIds } },
          data: { owner_id: null },
        });
        return { teamIds, newOwners };
      },
    );

    for (const { team_id, user_id } of newOwners) {
      this.teamSocketAccess.revokeUser(team_id, user_id);
    }
    for (const teamId of teamIds) {
      this.teamSocketAccess.revokeUser(teamId, userId);
    }
    await Promise.all(
      teamIds.map((teamId) =>
        this.retroGateway.handleTeamUserRemoved(teamId, userId),
      ),
    );
  }
}

/**
 * Who takes over the team when its only owner goes away: an admin before a
 * plain member. Nobody when another owner stays or the team becomes empty.
 */
export const findNewOwner = (
  members: TeamUsers[],
  leavingUserId: string,
): TeamUsers | undefined => {
  const others = members.filter(({ user_id }) => user_id !== leavingUserId);
  if (others.some(({ role }) => role === Role.OWNER)) return undefined;
  return others.find(({ role }) => role === Role.ADMIN) ?? others[0];
};

const getRole = async (
  tx: Prisma.TransactionClient,
  organizationId: string,
  userId: string,
): Promise<Role> => {
  const user = await tx.user.findFirst({
    where: { id: userId, organization_id: organizationId },
    select: { organization_role: true },
  });
  if (!user?.organization_role) throw new NotFoundException();
  return user.organization_role;
};

/** Owners manage everybody, admins everybody except owners. */
const assertCanManage = (callerRole: Role, role: Role) => {
  if (callerRole === Role.OWNER) return;
  if (callerRole !== Role.ADMIN || role === Role.OWNER) {
    throw new ForbiddenException("Insufficient organization permissions");
  }
};

const assertOwnerRemains = async (
  tx: Prisma.TransactionClient,
  organizationId: string,
  exceptUserId: string,
) => {
  const owners = await tx.user.count({
    where: {
      organization_id: organizationId,
      organization_role: Role.OWNER,
      id: { not: exceptUserId },
    },
  });
  if (owners === 0) throw organizationConflict("last_owner");
};

const refuseTakenSlug = async <T>(write: Promise<T>): Promise<T> => {
  try {
    return await write;
  } catch (error) {
    // The slug is the only unique value that the user chooses here.
    if (
      error instanceof PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw organizationConflict("slug_taken");
    }
    throw error;
  }
};
