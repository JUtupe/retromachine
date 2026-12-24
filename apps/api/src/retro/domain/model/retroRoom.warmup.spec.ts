import { present } from "../../../../test/helpers";
import { RetroRoom, type RetroRoomSnapshotV1 } from "./retroRoom.object";
import { createWarmupState } from "./warmup.object";

const saveAndRestore = (room: RetroRoom, changes: object = {}) => {
  const snapshot: RetroRoomSnapshotV1 = {
    ...structuredClone(room.getSnapshot()),
    ...changes,
  };
  return RetroRoom.restore(room.id, room.teamId, snapshot);
};

const createRoom = () =>
  new RetroRoom("retro", "team", [], createWarmupState("moles"));

describe("RetroRoom warmup", () => {
  test("starts in the warmup only when there is one", () => {
    expect(createRoom().roomState).toBe("warmup");
    expect(new RetroRoom("retro", "team", []).roomState).toBe("reflection");
  });

  test("restores the drawn game and the last result", () => {
    const room = createRoom();
    present(room.warmup).toggleSkip("user", "pump");
    present(room.warmup).startGame(["user"]);

    const restored = saveAndRestore(room);

    expect(present(restored.warmup).toState()).toEqual(
      present(room.warmup).toState(),
    );
    expect(restored.roomState).toBe("warmup");
  });

  test("restores an old snapshot without a warmup", () => {
    const restored = saveAndRestore(new RetroRoom("retro", "team", []), {
      warmup: undefined,
      warmupGame: undefined,
    });

    expect(restored.warmup).toBeNull();
    expect(restored.roomState).toBe("reflection");
  });

  test("replaces a saved draw of external links with a new draw", () => {
    const restored = saveAndRestore(createRoom(), {
      warmupGame: undefined,
      warmup: {
        candidates: [{ id: "one", name: "One", url: "https://example.com/" }],
        status: "spinning",
        spinEndsAt: 1,
      },
    });

    expect(present(restored.warmup).toState()).toEqual(createWarmupState());
    expect(restored.roomState).toBe("warmup");
  });

  test("replaces a game this version does not know with a new draw", () => {
    const restored = saveAndRestore(createRoom(), {
      warmupGame: { ...createWarmupState(), status: "revealed", gameId: "x" },
    });

    expect(present(restored.warmup).toState()).toEqual(createWarmupState());
  });

  test("saves a warmup that the previous version can leave", () => {
    expect(createRoom().getSnapshot().warmup).toMatchObject({
      candidates: [],
      status: "revealed",
    });
    expect(new RetroRoom("retro", "team", []).getSnapshot().warmup).toBeNull();
  });

  test("abandons a running game when the team moves on", () => {
    const room = createRoom();
    present(room.warmup).startGame(["user"]);

    room.changeState("reflection");

    expect(present(room.warmup).toState()).toMatchObject({
      status: "revealed",
      gameId: "moles",
      round: null,
    });
  });
});
