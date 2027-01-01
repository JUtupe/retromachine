import { AuthAbilityFactory } from "../../src/auth/auth.ability";
import { AuthService } from "../../src/auth/auth.service";
import type { JWTUser } from "../../src/auth/jwt/JWTUser";
import { BoardController } from "../../src/board/application/board.controller";
import { BoardService } from "../../src/board/board.service";
import { InvitesController } from "../../src/invites/invites.controller";
import type { PrismaService } from "../../src/prisma/prisma.service";
import { RetroRoom } from "../../src/retro/domain/model/retroRoom.object";
import { RetroRoomPersistence } from "../../src/retro/domain/retro-room.persistence";
import { TeamService } from "../../src/team/team.service";
import { cleanUp, connect, createUser } from "./database";

describe("a team in PostgreSQL", () => {
  let prisma: PrismaService;
  let teams: TeamService;
  let owner: JWTUser;
  let teamId: string;
  const teamIds: string[] = [];
  const userIds: string[] = [];

  beforeAll(async () => {
    prisma = await connect();
    teams = new TeamService(
      prisma,
      {
        handleTeamUserAdded: jest.fn(),
        handleTeamUserRemoved: jest.fn(),
        handleTeamDeleted: jest.fn(),
      } as never,
      { revokeUser: jest.fn(), revokeTeam: jest.fn() } as never,
    );
    const user = await createUser(prisma, "owner");
    userIds.push(user.id);
    owner = user as unknown as JWTUser;
  });
  beforeEach(async () => {
    const team = await teams.createTeam(owner, { name: "Database test" });
    teamIds.push(team.id);
    teamId = team.id;
  });
  afterAll(() => cleanUp(prisma, { teamIds, userIds }));

  const createTasks = async (descriptions: string[]) => {
    const start = Date.now();
    return prisma.task.createManyAndReturn({
      data: descriptions.map((description, index) => ({
        description,
        team_id: teamId,
        created_at: new Date(start + index),
      })),
    });
  };

  it("keeps one invite for an address written in different letter case", async () => {
    await teams.putTeamMember(owner, teamId, {
      email: "Jan.Nowak@Retromachina.test",
      role: "USER",
    });
    await teams.putTeamMember(owner, teamId, {
      email: " jan.nowak@retromachina.test ",
      role: "ADMIN",
    });

    await expect(
      prisma.invite.findMany({
        where: { team_id: teamId },
        select: { email: true, role: true },
      }),
    ).resolves.toEqual([
      { email: "jan.nowak@retromachina.test", role: "ADMIN" },
    ]);
  });

  it("invites an existing user instead of adding them", async () => {
    const user = await createUser(prisma, "member");
    userIds.push(user.id);

    await teams.putTeamMember(owner, teamId, {
      email: user.email.toUpperCase(),
      role: "USER",
    });

    await expect(
      prisma.teamUsers.count({ where: { team_id: teamId, user_id: user.id } }),
    ).resolves.toBe(0);
    await expect(
      prisma.invite.findMany({
        where: { team_id: teamId },
        select: { email: true },
      }),
    ).resolves.toEqual([{ email: user.email }]);
  });

  it("shows an invite when Google returns the address in other letter case", async () => {
    const email = `invited-${teamId}@retromachina.test`;
    await teams.putTeamMember(owner, teamId, { email, role: "ADMIN" });
    const sessions = { create: jest.fn(async (user) => user) };

    await new AuthService(sessions as never, prisma).googleAuth({
      id: `google-${teamId}`,
      email: email.toUpperCase(),
      emailVerified: true,
      firstName: "Jan",
      lastName: "",
      picture: "",
    });

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    userIds.push(user.id);
    await expect(
      prisma.teamUsers.count({ where: { user_id: user.id } }),
    ).resolves.toBe(0);
    await expect(
      new InvitesController(
        prisma,
        new AuthAbilityFactory(),
        teams,
      ).getReceivedInvites(user as unknown as JWTUser),
    ).resolves.toMatchObject([{ role: "ADMIN", team_name: "Database test" }]);
  });

  it("does not open a second account for the same address", async () => {
    const user = await createUser(prisma, "existing");
    userIds.push(user.id);
    const sessions = { create: jest.fn() };

    await expect(
      new AuthService(sessions as never, prisma).googleAuth({
        id: `other-google-${teamId}`,
        email: user.email.toUpperCase(),
        emailVerified: true,
        firstName: "Jan",
        lastName: "",
        picture: "",
      }),
    ).rejects.toMatchObject({ code: "P2002" });

    expect(sessions.create).not.toHaveBeenCalled();
    await expect(
      prisma.user.count({
        where: { email: { equals: user.email, mode: "insensitive" } },
      }),
    ).resolves.toBe(1);
  });

  it("removes a member and an invite whatever the letter case", async () => {
    const user = await createUser(prisma, "removed");
    userIds.push(user.id);
    const invited = "pending@retromachina.test";
    await teams.addUserToTeam(user.id, teamId, "USER");
    await teams.putTeamMember(owner, teamId, { email: invited, role: "USER" });

    for (const email of [user.email, invited]) {
      await teams.deleteTeamMember(owner, teamId, email.toUpperCase());
    }

    await expect(
      prisma.teamUsers.findMany({ where: { team_id: teamId } }),
    ).resolves.toEqual([{ team_id: teamId, user_id: owner.id, role: "OWNER" }]);
    await expect(
      prisma.invite.count({ where: { team_id: teamId } }),
    ).resolves.toBe(0);
  });

  it("refuses an address that was not normalized", async () => {
    await expect(
      prisma.invite.create({
        data: { email: "Jan@Firma.test", team_id: teamId, from: owner.id },
      }),
    ).rejects.toThrow("Invite_email_normalized");
  });

  it("keeps the order of tasks after one of them is assigned", async () => {
    const [first] = await createTasks(["first", "second", "third"]);

    // The owner is indexed, so PostgreSQL writes the row in a new place.
    await prisma.task.update({
      where: { id: first.id },
      data: { owner_id: owner.id },
    });

    const boards = new BoardController(
      new BoardService(prisma),
      prisma,
      new AuthAbilityFactory(),
    );
    const { tasks } = await boards.getBoard(
      { ...owner, teams: [{ id: teamId, role: "OWNER" }] },
      teamId,
    );
    expect(tasks.map(({ text }) => text)).toEqual(["first", "second", "third"]);
  });

  it("saves and restores a room with text that jsonb would refuse", async () => {
    const persistence = new RetroRoomPersistence(prisma);
    const retro = await prisma.retrospective.create({
      data: { team_id: teamId, date: new Date(), is_running: true },
    });
    const room = new RetroRoom(retro.id, teamId, []);
    room.cards.push({
      id: "card",
      // An emoji cut in half, the way the card length limit may do it.
      text: `NUL \u0000 and ${"😀".slice(0, 1)}`,
      authorId: owner.id,
      columnId: "column",
      parentCardId: null,
    });

    await persistence.persist(room);

    const rooms = await persistence.recoverRunningRooms();
    expect(rooms.find(({ id }) => id === retro.id)?.cards).toEqual([
      { ...room.cards[0], text: "NUL  and \uFFFD" },
    ]);
  });

  it("removes a team together with everything that belongs to it", async () => {
    const [task] = await createTasks(["to be removed"]);
    const retro = await prisma.retrospective.create({
      data: { team_id: teamId, date: new Date(), is_running: false },
    });
    const { default_column_id } = await prisma.board.findUniqueOrThrow({
      where: { team_id: teamId },
    });
    await prisma.task.update({
      where: { id: task.id },
      data: {
        owner_id: owner.id,
        retro_id: retro.id,
        column_id: default_column_id,
      },
    });

    await teams.deleteTeam(teamId);

    const where = { team_id: teamId };
    await expect(
      Promise.all([
        prisma.task.count({ where }),
        prisma.retrospective.count({ where }),
        prisma.boardColumn.count({ where }),
        prisma.teamUsers.count({ where }),
      ]),
    ).resolves.toEqual([0, 0, 0, 0]);
  });
});
