import { ForbiddenError } from "@casl/ability";
import { AuthAbilityFactory } from "../../auth/auth.ability";
import type { JWTUser } from "../../auth/jwt/JWTUser";
import { RetroController } from "./retro.controller";

jest.mock(
  "generated/prisma/client",
  () => ({ Role: { USER: "USER", ADMIN: "ADMIN", OWNER: "OWNER" } }),
  { virtual: true },
);
jest.mock("../../prisma/prisma.service", () => ({ PrismaService: class {} }));
jest.mock(
  "src/prisma/prisma.service",
  () => jest.requireMock("../../prisma/prisma.service"),
  { virtual: true },
);
jest.mock(
  "src/auth/jwt/jwt.guard",
  () => jest.requireActual("../../auth/jwt/jwt.guard"),
  { virtual: true },
);
jest.mock(
  "src/auth/jwt/jwtuser.decorator",
  () => jest.requireActual("../../auth/jwt/jwtuser.decorator"),
  { virtual: true },
);
jest.mock("../domain/retro.service", () => ({ RetroService: class {} }));

const userOf = (teamId: string) =>
  ({ id: "user", teams: [{ id: teamId, role: "USER" }] }) as JWTUser;

describe("RetroController archive access", () => {
  const archive = { source: "board", actionPoints: [] };
  const retro = {
    id: "retro",
    team_id: "team",
    date: new Date(),
    is_running: false,
    room_state: { cards: [] },
  };
  const loadArchive = jest.fn(async () => archive);
  const controller = new RetroController(
    {} as never,
    { loadArchive } as never,
    {
      retrospective: {
        findUniqueOrThrow: async () => retro,
        findMany: async () => [retro],
      },
      team: { findUniqueOrThrow: async () => ({ id: "team" }) },
    } as never,
    new AuthAbilityFactory(),
    {} as never,
  );

  beforeEach(() => loadArchive.mockClear());

  it("gives the archive of a single retro to a team member", async () => {
    const response = await controller.getRetro(userOf("team"), "retro");

    expect(response.archive).toBe(archive);
    expect(response).not.toHaveProperty("room_state");
  });

  it("refuses someone from outside the team before reading the archive", async () => {
    await expect(
      controller.getRetro(userOf("other-team"), "retro"),
    ).rejects.toThrow(ForbiddenError);
    expect(loadArchive).not.toHaveBeenCalled();
  });

  it("keeps the list light", async () => {
    const [item] = await controller.getTeamRetros(userOf("team"), "team");

    expect(Object.keys(item).sort()).toEqual([
      "date",
      "id",
      "is_running",
      "stats",
      "team_id",
    ]);
    expect(loadArchive).not.toHaveBeenCalled();
  });
});
