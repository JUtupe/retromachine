import type { Retrospective } from "generated/prisma/client";
import type { RetroArchive } from "shared/model/retro/retro.response";
import { type PrismaArgs } from "../../../test/helpers";
import { RetroRoom } from "./model/retroRoom.object";
import { RetroRoomPersistence } from "./retro-room.persistence";

jest.mock("../../prisma/prisma.service", () => ({ PrismaService: class {} }));

type User = { id: string; nick: string; avatar_link: string; email: string };
type Task = {
  id: string;
  description: string;
  owner_id: string | null;
  retro_id: string;
};
type SnapshotArchive = Extract<RetroArchive, { source: "snapshot" }>;

const user = (id: string, nick: string): User => ({
  id,
  nick,
  avatar_link: `${id}.png`,
  email: `${id}@example.com`,
});
const person = (id: string, nick: string | null) => ({
  id,
  nick,
  avatar_link: nick === null ? null : `${id}.png`,
});

describe("retro archive", () => {
  let retro: Retrospective;
  let users: User[];
  let board: Task[];
  let database: any;
  let persistence: RetroRoomPersistence;
  let room: RetroRoom;

  beforeEach(() => {
    retro = {
      id: "retro",
      team_id: "team",
      date: new Date(),
      is_running: true,
      room_state: null,
    };
    users = [user("ola", "Ola"), user("jan", "Jan"), user("ewa", "Ewa")];
    board = [];
    const saveRetro = async ({ data }: PrismaArgs) => {
      retro = { ...retro, ...data };
    };
    database = {
      retrospective: {
        findMany: jest.fn(async () => (retro.is_running ? [retro] : [])),
        update: jest.fn(saveRetro),
        updateMany: jest.fn(saveRetro),
      },
      task: {
        findMany: jest.fn(async ({ where }) =>
          board.filter((task) => task.retro_id === where.retro_id),
        ),
      },
      user: {
        findMany: jest.fn(async ({ where, select }) =>
          users
            .filter((item) => where.id.in.includes(item.id))
            .map((item) =>
              Object.fromEntries(
                Object.keys(select).map((key) => [
                  key,
                  item[key as keyof typeof item],
                ]),
              ),
            ),
        ),
      },
    };
    persistence = new RetroRoomPersistence(database);
    room = new RetroRoom("retro", "team", [
      {
        id: "good",
        name: "Good",
        description: "",
        teamCardsAmount: 0,
        isWriting: false,
      },
    ]);
  });

  const addActionPoint = (id: string, description: string, owner: string) => {
    const task = { id, description, owner_id: owner, retro_id: "retro" };
    board.push(task);
    room.addTask({
      ...task,
      created_at: new Date(),
      updated_at: new Date(),
      parentCardId: "card",
    } as RetroRoom["tasks"][number]);
  };
  const addCard = (authorId: string) =>
    room.cards.push({
      id: "card",
      text: "Release on Friday",
      authorId,
      columnId: "good",
      parentCardId: null,
    });
  const loadSnapshot = async () => {
    const archive = await persistence.loadArchive(retro);
    expect(archive?.source).toBe("snapshot");
    return archive as SnapshotArchive;
  };

  it("keeps action points when their tasks are edited, reassigned or deleted", async () => {
    addActionPoint("edited", "Write the runbook", "ola");
    addActionPoint("deleted", "Rotate the keys", "jan");
    await persistence.finish(room);

    board = [{ ...board[0], description: "Something else", owner_id: "jan" }];

    expect(retro.is_running).toBe(false);
    expect((await loadSnapshot()).actionPoints).toEqual([
      { id: "edited", text: "Write the runbook", owner: person("ola", "Ola") },
      { id: "deleted", text: "Rotate the keys", owner: person("jan", "Jan") },
    ]);
    expect(database.task.findMany).not.toHaveBeenCalled();
  });

  it("keeps people who left early, left the team or changed their name", async () => {
    room.addUser("socket-ola", users[0] as never, "USER");
    room.addParticipant("ola");
    room.addUser("socket-jan", users[1] as never, "USER");
    room.addParticipant("jan");
    room.removeUser("socket-ola");
    room.onTeamUserRemoved("jan");
    await persistence.finish(room);

    users = [user("ola", "Renamed")];

    expect((await loadSnapshot()).attendance).toEqual({
      people: [person("ola", "Ola"), person("jan", "Jan")],
      isComplete: true,
    });
  });

  it("names a task owner who was not in the room without listing them as present", async () => {
    room.addParticipant("ola");
    addActionPoint("task", "Ask Ewa", "ewa");
    await persistence.finish(room);

    const archive = await loadSnapshot();
    expect(archive.actionPoints[0].owner).toEqual(person("ewa", "Ewa"));
    expect(archive.attendance?.people).toEqual([person("ola", "Ola")]);
  });

  it("saves no e-mails with the names", async () => {
    room.addParticipant("ola");
    await persistence.finish(room);

    expect(JSON.stringify(retro.room_state)).toContain("Ola");
    expect(JSON.stringify(retro.room_state)).not.toContain("@example.com");
  });

  it("saves changes that were never written during the retro", async () => {
    await persistence.persist(room);
    room.changeColumnName("good", "Renamed column");
    await persistence.finish(room);

    expect((await loadSnapshot()).columns[0].name).toBe("Renamed column");
  });

  it("keeps the names when a late write lands after the end", async () => {
    room.addParticipant("ola");
    await persistence.finish(room);
    await persistence.persist(room);
    users = [];

    expect(retro.is_running).toBe(false);
    expect((await loadSnapshot()).attendance?.people).toEqual([
      person("ola", "Ola"),
    ]);
  });

  it("has no archive while the retro is running", async () => {
    await persistence.persist(room);
    expect(await persistence.loadArchive(retro)).toBeNull();
  });

  describe("retros from before attendance was saved", () => {
    const dropNewFields = () => {
      const oldState = { ...(retro.room_state as Record<string, unknown>) };
      delete oldState.attendance;
      delete oldState.people;
      retro.room_state = oldState as Retrospective["room_state"];
    };

    it("shows what the old snapshot has and admits nobody saved who was there", async () => {
      addCard("jan");
      addActionPoint("task", "Write the runbook", "ola");
      await persistence.finish(room);
      dropNewFields();
      board = [];

      const archive = await loadSnapshot();
      expect(archive.attendance).toBeNull();
      expect(archive.columns[0].topics[0].cards).toEqual([
        { id: "card", text: "Release on Friday", author: person("jan", "Jan") },
      ]);
      expect(archive.actionPoints).toEqual([
        { id: "task", text: "Write the runbook", owner: person("ola", "Ola") },
      ]);
    });

    it("does not invent a name for an account that is gone", async () => {
      addCard("jan");
      await persistence.finish(room);
      dropNewFields();
      users = [];

      const archive = await loadSnapshot();
      expect(archive.columns[0].topics[0].cards[0].author).toEqual(
        person("jan", null),
      );
    });

    it("opens a retro without a saved room with its tasks from the board", async () => {
      retro.is_running = false;
      addActionPoint("task", "Still on the board", "ola");

      expect(await persistence.loadArchive(retro)).toEqual({
        source: "board",
        actionPoints: [
          {
            id: "task",
            text: "Still on the board",
            owner: person("ola", "Ola"),
          },
        ],
      });
    });

    it("continues a retro running during the deployment and marks its attendance as partial", async () => {
      addCard("jan");
      await persistence.persist(room);
      dropNewFields();

      [room] = await persistence.recoverRunningRooms();
      expect(retro.is_running).toBe(true);
      room.addParticipant("ola");
      await persistence.persist(room);
      // A second restart must not turn the partial list into a full one.
      [room] = await persistence.recoverRunningRooms();
      await persistence.finish(room);

      expect((await loadSnapshot()).attendance).toEqual({
        people: [person("jan", "Jan"), person("ola", "Ola")],
        isComplete: false,
      });
    });
  });
});
