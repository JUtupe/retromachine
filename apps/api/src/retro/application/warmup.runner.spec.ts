import { Logger } from "@nestjs/common";
import type { User as DBUser } from "generated/prisma/client";
import type { User } from "shared/model/retro/retroRoom.interface";
import { WARMUP_DRAW_MS } from "shared/model/warmup/warmup";
import { present } from "../../../test/helpers";
import { RetroRoom } from "../domain/model/retroRoom.object";
import { createWarmupState } from "../domain/model/warmup.object";
import { PROGRESS_INTERVAL_MS, WarmupRunner } from "./warmup.runner";

describe("WarmupRunner", () => {
  let runner: WarmupRunner;
  let room: RetroRoom;
  let syncRoom: jest.Mock;
  let sendProgress: jest.Mock;

  const createRoom = (id: string) => {
    const created = new RetroRoom(id, "team", [], createWarmupState("pump"));
    created.connectedUsers.set(`${id}-socket`, { userId: "ann" } as User);
    return created;
  };
  const move = (target: RetroRoom) =>
    runner.recordProgress(target, "ann", {
      roundId: present(present(target.warmup).toState().round).id,
      seq: 1,
      state: "playing",
      score: 10,
      x: 0,
      y: 0,
    });

  beforeEach(() => {
    jest.useFakeTimers();
    syncRoom = jest.fn().mockResolvedValue(undefined);
    sendProgress = jest.fn();
    runner = new WarmupRunner();
    runner.connect({ syncRoom, sendProgress });
    room = createRoom("room");
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("saves and sends nothing after the room is closed", async () => {
    await runner.startGame(room);
    await move(room);
    syncRoom.mockClear();

    runner.stop(room);

    expect(jest.getTimerCount()).toBe(0);
    await jest.advanceTimersByTimeAsync(60_000);
    expect(syncRoom).not.toHaveBeenCalled();
    expect(sendProgress).not.toHaveBeenCalled();
  });

  it("keeps the other rooms going when one is closed", async () => {
    const other = createRoom("other");
    await runner.startDraw(room);
    await runner.startDraw(other);

    runner.stop(room);
    await jest.advanceTimersByTimeAsync(WARMUP_DRAW_MS);

    expect(present(room.warmup).toState().status).toBe("drawing");
    expect(present(other.warmup).toState().status).toBe("revealed");
  });

  it("does not send moves that the end of the warmup overtook", async () => {
    await runner.startGame(room);
    await move(room);

    room.changeState("reflection");
    await jest.advanceTimersByTimeAsync(PROGRESS_INTERVAL_MS);

    expect(sendProgress).not.toHaveBeenCalled();
  });

  it("logs a failed save at the end of a draw and still allows a game", async () => {
    const logged = jest.spyOn(Logger.prototype, "error").mockReturnValue();
    await runner.startDraw(room);
    const failure = new Error("Database unavailable");
    syncRoom.mockRejectedValueOnce(failure);

    await jest.advanceTimersByTimeAsync(WARMUP_DRAW_MS);
    expect(logged).toHaveBeenCalledWith("Could not save the warmup", failure);

    await runner.startGame(room);
    expect(present(room.warmup).isPlaying).toBe(true);
  });

  it("gives one place in the game to a player with two tabs", async () => {
    const ann = { id: "ann", avatar_link: "" } as DBUser;
    room = new RetroRoom("room", "team", [], createWarmupState("pump"));
    room.addUser("tab-1", ann, "USER");
    room.addUser("tab-2", ann, "USER");

    await runner.startGame(room);

    const { players } = present(present(room.warmup).toState().round);
    expect(players.map(({ userId }) => userId)).toEqual(["ann"]);
  });

  it("leaves a retro without a warmup alone", () => {
    runner.resume(new RetroRoom("plain", "team", []));

    expect(jest.getTimerCount()).toBe(0);
  });
});
