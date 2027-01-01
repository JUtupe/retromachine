import { randomUUID } from "node:crypto";
import { PrismaService } from "src/prisma/prisma.service";
import { requireEnv } from "../../src/common/env";

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

/** These tests write to the database, so they accept only a local one. */
export const connect = async (): Promise<PrismaService> => {
  const { hostname, searchParams } = new URL(requireEnv("DATABASE_URL"));
  if (!LOCAL_HOSTS.has(hostname) || searchParams.has("host")) {
    throw new Error(`Refusing to test on the database host "${hostname}"`);
  }
  const prisma = new PrismaService();
  await prisma.$connect();
  return prisma;
};

export const createUser = (prisma: PrismaService, name = "user") => {
  const id = randomUUID();
  return prisma.user.create({
    data: {
      id,
      nick: name,
      email: `${name}-${id}@retromachina.test`,
      email_verified: true,
      avatar_link: "",
      google_id: id,
    },
  });
};

/** Removes the teams first: users are kept as long as something needs them. */
export const cleanUp = async (
  prisma: PrismaService,
  {
    teamIds,
    userIds,
    organizationIds = [],
  }: { teamIds: string[]; userIds: string[]; organizationIds?: string[] },
) => {
  await prisma.team.deleteMany({ where: { id: { in: teamIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.organization.deleteMany({
    where: { id: { in: organizationIds } },
  });
  await prisma.$disconnect();
};
