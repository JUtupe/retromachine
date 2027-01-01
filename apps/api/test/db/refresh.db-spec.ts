import { JwtService } from "@nestjs/jwt";
import {
  AuthSessionService,
  REFRESH_REUSE_GRACE_MS,
} from "../../src/auth/session/auth-session.service";
import type { PrismaService } from "../../src/prisma/prisma.service";
import { cleanUp, connect, createUser } from "./database";

describe("refresh token rotation under READ COMMITTED", () => {
  let prisma: PrismaService;
  let sessions: AuthSessionService;
  const userIds: string[] = [];

  beforeAll(async () => {
    process.env.JWT_SECRET ??= "database-test-secret";
    prisma = await connect();
    sessions = new AuthSessionService(prisma, new JwtService());
  });
  afterAll(() => cleanUp(prisma, { teamIds: [], userIds }));

  it("lets only one of the parallel refreshes exchange a token", async () => {
    const user = await createUser(prisma);
    userIds.push(user.id);

    for (let round = 0; round < 20; round++) {
      const { refresh_token } = await sessions.create(user);

      const results = await Promise.all(
        Array.from({ length: 5 }, () => sessions.refresh(refresh_token)),
      );

      // The others are tabs on other subdomains, which stay signed in.
      expect(results.filter((result) => result.refresh_token)).toHaveLength(1);
    }

    await expect(
      prisma.authSession.count({
        where: { user_id: user.id, revoked_at: null },
      }),
    ).resolves.toBe(20);
  });

  it("ends the session when an old token comes back", async () => {
    const user = await createUser(prisma);
    userIds.push(user.id);
    const { refresh_token } = await sessions.create(user);
    await sessions.refresh(refresh_token);
    await prisma.authRefreshToken.updateMany({
      where: { Session: { user_id: user.id }, used_at: { not: null } },
      data: { used_at: new Date(Date.now() - REFRESH_REUSE_GRACE_MS - 1) },
    });

    await expect(sessions.refresh(refresh_token)).rejects.toThrow();

    await expect(
      prisma.authSession.findFirstOrThrow({ where: { user_id: user.id } }),
    ).resolves.toMatchObject({ revoked_at: expect.any(Date) });
  });
});
