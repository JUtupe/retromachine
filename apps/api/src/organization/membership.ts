import { ForbiddenException, NotFoundException } from "@nestjs/common";
import type { Prisma, Role } from "generated/prisma/client";
import { organizationConflict } from "./organization-conflict";

type Transaction = Prisma.TransactionClient;

/**
 * The rule kept here: everybody in a team of an organization is in that
 * organization. It spans three tables, so the transactions that could break it
 * lock rows, always in this order: organization, team, user.
 */

/** Members leave, get roles and take team slugs one transaction at a time. */
export const lockOrganization = async (tx: Transaction, id: string) => {
  const rows = await tx.$queryRaw<unknown[]>`
    SELECT 1 FROM "Organization" WHERE "id" = ${id} FOR NO KEY UPDATE`;
  if (rows.length === 0) throw new NotFoundException();
};

/** Nobody joins the team until the transaction ends. */
export const lockTeam = async (tx: Transaction, id: string) => {
  await tx.$queryRaw`SELECT 1 FROM "Team" WHERE "id" = ${id} FOR UPDATE`;
};

/** Needs `lockOrganization`; the user in the request may be out of date. */
export const assertOrganizationMember = async (
  tx: Transaction,
  organizationId: string,
  userId: string,
) => {
  const count = await tx.user.count({
    where: { id: userId, organization_id: organizationId },
  });
  if (count === 0) throw new ForbiddenException();
};

/** Does nothing for a member; refuses a member of another organization. */
export const joinOrganization = async (
  tx: Transaction,
  organizationId: string,
  userId: string,
) => {
  const joined = await tx.user.updateMany({
    where: { id: userId, organization_id: null },
    data: { organization_id: organizationId, organization_role: "USER" },
  });
  if (joined.count > 0) return;

  // Writes the same value to lock the row: a member who is just being removed
  // must not get into a team after their teams were cleared.
  const member = await tx.user.updateMany({
    where: { id: userId, organization_id: organizationId },
    data: { organization_id: organizationId },
  });
  if (member.count === 0) throw organizationConflict("in_other_organization");
};

/** The only way into an existing team. Joins its organization as well. */
export const joinTeam = async (
  tx: Transaction,
  { teamId, userId, role }: { teamId: string; userId: string; role: Role },
) => {
  // Waits for a move of the team to an organization.
  const [team] = await tx.$queryRaw<{ organization_id: string | null }[]>`
    SELECT "organization_id" FROM "Team" WHERE "id" = ${teamId} FOR SHARE`;
  if (!team) throw new NotFoundException();

  if (team.organization_id) {
    await joinOrganization(tx, team.organization_id, userId);
  }
  const { User: user } = await tx.teamUsers.create({
    data: { team_id: teamId, user_id: userId, role },
    select: { User: { select: { email: true } } },
  });
  // Whoever joins by a link does not need the invitation any more.
  if (user) {
    await tx.invite.deleteMany({
      where: { team_id: teamId, email: user.email },
    });
  }
};
