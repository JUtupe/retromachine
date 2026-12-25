import { JwtService } from "@nestjs/jwt";
import { AuthSessionService } from "../../src/auth/session/auth-session.service";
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

  it("lets only one of the parallel refreshes use a token", async () => {
    const user = await createUser(prisma);
    userIds.push(user.id);

    for (let round = 0; round < 20; round++) {
      const { refresh_token } = await sessions.create(user);

      const results = await Promise.allSettled(
        Array.from({ length: 5 }, () => sessions.refresh(refresh_token)),
      );

      expect(
        results.filter(({ status }) => status === "fulfilled"),
      ).toHaveLength(1);
    }

    // Every round ended with a replayed token, which has to end the session.
    await expect(
      prisma.authSession.count({
        where: { user_id: user.id, revoked_at: null },
      }),
    ).resolves.toBe(0);
  });
});
