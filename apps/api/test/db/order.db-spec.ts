import { randomUUID } from "node:crypto";
import { AuthAbilityFactory } from "../../src/auth/auth.ability";
import type { JWTUser } from "../../src/auth/jwt/JWTUser";
import { BoardController } from "../../src/board/application/board.controller";
import { BoardService } from "../../src/board/board.service";
import { InvitesController } from "../../src/invites/invites.controller";
import { getEffectivePokerDecks } from "../../src/poker/poker-decks";
import type { PrismaService } from "../../src/prisma/prisma.service";
import { RetroController } from "../../src/retro/application/retro.controller";
import { RetroRoomPersistence } from "../../src/retro/domain/retro-room.persistence";
import { TaskController } from "../../src/task/application/task.controller";
import { TeamController } from "../../src/team/application/team.controller";
import { TeamService } from "../../src/team/team.service";
import { UserController } from "../../src/user/application/user.controller";
import { cleanUp, connect, createUser } from "./database";

const SAME_TIME = new Date("2026-01-01T12:00:00Z");

/** Ids in the order in which a list should return them. */
const sortedIds = (amount = 3) =>
  Array.from({ length: amount }, () => randomUUID()).sort();
const ids = (items: { id: string }[]) => items.map(({ id }) => id);

/**
 * PostgreSQL returns rows as they lie in the table when a query does not ask
 * for an order. Every test writes them from the last to the first and edits the
 * first one, so a list without its own order comes back wrong.
 */
describe("the order of lists in PostgreSQL", () => {
  const abilities = new AuthAbilityFactory();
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
      { handleTeamUserAdded: jest.fn() } as never,
      { revokeUser: jest.fn() } as never,
    );
  });
  beforeEach(async () => {
    const user = await createUser(prisma, "owner");
    userIds.push(user.id);
    const team = await teams.createTeam(user as unknown as JWTUser, {
      name: "Order test",
    });
    teamIds.push(team.id);
    teamId = team.id;
    owner = {
      ...user,
      teams: [{ id: teamId, role: "OWNER" }],
    } as unknown as JWTUser;
  });
  afterAll(() => cleanUp(prisma, { teamIds, userIds }));

  const getBoard = () =>
    new BoardController(new BoardService(prisma), prisma, abilities).getBoard(
      owner,
      teamId,
    );

  it("lists tasks from the oldest, also after an edit", async () => {
    const retro = await prisma.retrospective.create({
      data: { team_id: teamId, date: SAME_TIME, is_running: false },
    });
    const [first, second, third, fourth] = sortedIds(4);
    const at = (minutes: number) =>
      new Date(SAME_TIME.getTime() + minutes * 60_000);
    // The two in the middle were added at the same moment.
    for (const [id, created_at] of [
      [first, at(3)],
      [fourth, at(2)],
      [third, at(2)],
      [second, at(1)],
    ] as const) {
      await prisma.task.create({
        data: {
          id,
          created_at,
          description: id,
          team_id: teamId,
          retro_id: retro.id,
        },
      });
    }
    await prisma.task.update({
      where: { id: second },
      data: { description: "edited", owner_id: owner.id },
    });

    const expected = [second, third, fourth, first];
    const tasks = new TaskController(prisma, abilities);
    expect(ids(await tasks.getTasks(owner, { team_id: teamId }))).toEqual(
      expected,
    );
    expect(ids(await tasks.getTasks(owner, { retro_id: retro.id }))).toEqual(
      expected,
    );
    expect(ids((await getBoard()).tasks)).toEqual(expected);
    // A retro without a saved room shows its tasks in the archive.
    const archive = await new RetroRoomPersistence(prisma).loadArchive(retro);
    expect(archive?.actionPoints.map(({ text }) => text)).toEqual([
      "edited",
      third,
      fourth,
      first,
    ]);
  });

  it("lists board columns by position, also after a rename", async () => {
    const { columns, defaultColumnId } = await getBoard();
    const added = sortedIds(2);
    const wanted = [added[1], ...ids(columns), added[0]].map((id, order) => ({
      id,
      order,
      name: `Column ${order}`,
    }));

    await new BoardController(
      new BoardService(prisma),
      prisma,
      abilities,
    ).editBoard(
      owner,
      { columns: wanted.toReversed(), defaultColumnId },
      teamId,
    );
    await prisma.boardColumn.update({
      where: { id: wanted[0].id },
      data: { name: "Renamed" },
    });

    expect((await getBoard()).columns.map(({ name }) => name)).toEqual([
      "Renamed",
      ...wanted.slice(1).map(({ name }) => name),
    ]);
  });

  it("keeps reflection cards in place after an edit", async () => {
    const expected = sortedIds();
    for (const id of expected.toReversed()) {
      await prisma.reflectionCard.create({
        data: { id, team_id: teamId, user_id: owner.id, text: "card" },
      });
    }
    await teams.editReflectionCard(expected[0], teamId, owner.id, {
      text: "edited",
    });

    const cards = await new TeamController(
      teams,
      prisma,
      abilities,
    ).getReflectionCards(owner, teamId);
    expect(ids(cards)).toEqual(expected);
  });

  it("keeps invites in place after a role change", async () => {
    const expected = ["a", "b", "c"].map((name) => `${name}@retromachina.test`);
    for (const email of expected.toReversed()) {
      await teams.putTeamMember(owner, teamId, { email, role: "USER" });
    }
    await teams.putTeamMember(owner, teamId, {
      email: expected[0],
      role: "ADMIN",
    });

    const invites = await new InvitesController(prisma, abilities).getInvites(
      owner,
      teamId,
    );
    expect(invites.map(({ email }) => email)).toEqual(expected);
  });

  it("keeps members in place after a role change", async () => {
    const members = await Promise.all(
      ["one", "two", "three"].map((name) => createUser(prisma, name)),
    );
    userIds.push(...ids(members));
    const byId = members.toSorted((a, b) => (a.id < b.id ? -1 : 1));
    for (const { email } of byId.toReversed()) {
      await teams.putTeamMember(owner, teamId, { email, role: "USER" });
    }
    await teams.putTeamMember(owner, teamId, {
      email: byId[0].email,
      role: "ADMIN",
    });

    const users = await new UserController(prisma, abilities).getUsers(
      owner,
      teamId,
    );
    expect(ids(users)).toEqual([owner.id, ...ids(members)].sort());
  });

  it("keeps the teams of a user in place after a role change", async () => {
    const member = await createUser(prisma, "member");
    userIds.push(member.id);
    const expected = sortedIds();
    teamIds.push(...expected);
    for (const id of expected.toReversed()) {
      await prisma.team.create({
        data: {
          id,
          name: "Order test",
          TeamUser: { create: { user_id: member.id, role: "USER" } },
        },
      });
    }
    await prisma.teamUsers.update({
      where: {
        team_id_user_id: { team_id: expected[0], user_id: member.id },
      },
      data: { role: "ADMIN" },
    });

    const { teams: listed } = await new UserController(
      prisma,
      abilities,
    ).getUser(member as unknown as JWTUser);
    expect(ids(listed)).toEqual(expected);
  });

  it("lists retros from the latest, also when two share a date", async () => {
    const [latest, ...sameDate] = sortedIds(4);
    for (const id of sameDate.toReversed()) {
      await prisma.retrospective.create({
        data: { id, team_id: teamId, date: SAME_TIME, is_running: false },
      });
    }
    await prisma.retrospective.create({
      data: {
        id: latest,
        team_id: teamId,
        date: new Date(SAME_TIME.getTime() + 1),
        is_running: false,
      },
    });

    const retros = await new RetroController(
      {} as never,
      {} as never,
      prisma,
      abilities,
      {} as never,
    ).getTeamRetros(owner, teamId);
    expect(ids(retros)).toEqual([latest, ...sameDate]);
  });

  it("keeps poker decks created at the same moment in place", async () => {
    const expected = sortedIds();
    for (const id of expected.toReversed()) {
      await prisma.pokerDeck.create({
        data: {
          id,
          team_id: teamId,
          name: "Deck",
          cards: ["1", "2"],
          created_at: SAME_TIME,
        },
      });
    }
    await prisma.pokerDeck.update({
      where: { id: expected[0] },
      data: { name: "Renamed" },
    });

    const decks = await getEffectivePokerDecks(prisma, teamId);
    expect(ids(decks).slice(-expected.length)).toEqual(expected);
  });
});
