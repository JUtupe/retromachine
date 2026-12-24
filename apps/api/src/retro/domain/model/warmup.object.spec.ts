import type { WarmupProgressCommand } from "shared/model/retro/retro.commands";
import {
  WARMUP_DRAW_MS,
  WARMUP_GAMES,
  type WarmupGameId,
  type WarmupPlayerState,
} from "shared/model/warmup/warmup";
import { present } from "../../../../test/helpers";
import {
  COUNTDOWN_MS,
  createWarmupState,
  IDLE_TIMEOUT_MS,
  Warmup,
} from "./warmup.object";

const NOW = 1_000_000;
const START = NOW + COUNTDOWN_MS;

const startedGame = (gameId: WarmupGameId, userIds: string[]) => {
  const warmup = new Warmup(createWarmupState(gameId));
  expect(warmup.startGame(userIds, NOW)).toBe(true);
  let seq = 0;

  return {
    warmup,
    send: (
      userId: string,
      now: number,
      state: WarmupPlayerState,
      score = 0,
      overrides: Partial<WarmupProgressCommand> = {},
    ) => {
      seq += 1;
      return warmup.recordProgress(
        userId,
        {
          roundId: present(warmup.toState().round).id,
          seq,
          state,
          score,
          x: 0,
          y: 0,
          ...overrides,
        },
        now,
      );
    },
    player: (userId: string) =>
      warmup.toState().round?.players.find((item) => item.userId === userId),
    status: () => warmup.toState().status,
  };
};

describe("Warmup draw", () => {
  it("draws a game and reveals it when the draw ends", () => {
    const warmup = new Warmup(createWarmupState());

    expect(warmup.startDraw(NOW)).toBe(true);
    expect(warmup.toState()).toMatchObject({
      status: "drawing",
      gameId: expect.any(String),
      drawEndsAt: NOW + WARMUP_DRAW_MS,
    });
    expect(warmup.getAdvanceDelay(NOW)).toBe(WARMUP_DRAW_MS);

    expect(warmup.advance(NOW + WARMUP_DRAW_MS - 1)).toBe(false);
    expect(warmup.startDraw(NOW + 1)).toBe(false);
    expect(warmup.advance(NOW + WARMUP_DRAW_MS)).toBe(true);
    expect(warmup.toState()).toMatchObject({
      status: "revealed",
      drawEndsAt: null,
    });
    expect(warmup.getAdvanceDelay(NOW)).toBeNull();
  });

  it("never draws the current game nor a skipped one", () => {
    const playable: WarmupGameId = "moles";
    const skipped = WARMUP_GAMES.map(({ id }) => id).filter(
      (id) => id !== playable && id !== "pump",
    );

    for (let attempt = 0; attempt < 20; attempt++) {
      const warmup = new Warmup(createWarmupState("pump"));
      skipped.forEach((gameId, index) => {
        warmup.toggleSkip(`user-${index}`, gameId);
      });
      warmup.startDraw(NOW);
      expect(warmup.toState().gameId).toBe(playable);
    }
  });

  it("still draws when every game was skipped", () => {
    const warmup = new Warmup(createWarmupState("pump"));
    WARMUP_GAMES.forEach(({ id }, index) => {
      warmup.toggleSkip(`user-${index}`, id);
    });

    expect(warmup.startDraw(NOW)).toBe(true);
    expect(warmup.toState().gameId).not.toBe("pump");
  });

  it("lets each person skip one game and change their mind", () => {
    const warmup = new Warmup(createWarmupState());

    warmup.toggleSkip("first", "pump");
    warmup.toggleSkip("second", "crank");
    warmup.toggleSkip("first", "moles");
    expect(warmup.toState().skippedGames).toEqual({
      first: "moles",
      second: "crank",
    });

    warmup.toggleSkip("first", "moles");
    expect(warmup.toState().skippedGames).toEqual({ second: "crank" });

    warmup.startDraw(NOW);
    expect(warmup.toggleSkip("first", "pump")).toBe(false);
  });
});

describe("Warmup round", () => {
  it("needs a drawn game and at least one player", () => {
    expect(new Warmup(createWarmupState()).startGame(["a"], NOW)).toBe(false);
    expect(new Warmup(createWarmupState("pump")).startGame([], NOW)).toBe(
      false,
    );
  });

  it("ends a race with the first person to finish", () => {
    const game = startedGame("pump", ["a", "b"]);

    game.send("a", START + 2000, "playing", 60);
    expect(game.warmup.advance(START + 2000)).toBe(false);
    game.send("b", START + 3000, "finished", 100);
    expect(game.warmup.advance(START + 3000)).toBe(true);

    expect(game.status()).toBe("finished");
    expect(game.player("a")).toMatchObject({ state: "playing", score: 60 });
    expect(game.player("b")).toMatchObject({ state: "finished", score: 100 });
    expect(game.send("a", START + 3100, "finished", 100)).toBe(false);
  });

  it("ends a survival round shortly after one person is left", () => {
    const game = startedGame("jump-rope", ["a", "b", "c"]);

    game.send("a", START + 2000, "out", 3);
    expect(game.warmup.advance(START + 2000)).toBe(false);
    game.send("b", START + 4000, "out", 5);
    expect(game.warmup.advance(START + 4000)).toBe(false);

    const delay = present(game.warmup.getAdvanceDelay(START + 4000));
    expect(delay).toBeLessThan(1000);
    expect(game.warmup.advance(START + 4000 + delay)).toBe(true);
    expect(game.status()).toBe("finished");
    expect(game.player("c")?.state).toBe("playing");
  });

  it("lets the last two people fall together", () => {
    const game = startedGame("jump-rope", ["a", "b"]);

    game.send("a", START + 2000, "out", 4);
    expect(game.warmup.advance(START + 2000)).toBe(false);
    expect(game.send("b", START + 2100, "out", 4)).toBe(true);
    expect(game.warmup.advance(START + 2100)).toBe(true);
    expect(game.player("b")).toMatchObject({ state: "out", score: 4 });
  });

  it("lets one person play a survival game until they fall", () => {
    const game = startedGame("coconuts", ["a"]);

    for (let second = 0; second < 10; second++) {
      const now = START + second * 1000;
      game.send("a", now, "playing", second);
      expect(game.warmup.advance(now)).toBe(false);
    }
    game.send("a", START + 10_000, "out", 10);
    expect(game.warmup.advance(START + 10_000)).toBe(true);
  });

  it("ends a timed round when everyone sent the final score", () => {
    const game = startedGame("moles", ["a", "b"]);

    game.send("a", START + 16_000, "finished", 12);
    expect(game.warmup.advance(START + 16_000)).toBe(false);
    game.send("b", START + 16_200, "finished", 9);
    expect(game.warmup.advance(START + 16_200)).toBe(true);
  });

  it("does not wait for someone who left", () => {
    const game = startedGame("coconuts", ["a", "b", "gone"]);
    let now = START;

    for (; now <= START + IDLE_TIMEOUT_MS; now += 1000) {
      game.send("a", now, "playing");
      game.send("b", now, "playing");
      expect(game.warmup.advance(now)).toBe(false);
    }
    game.send("a", now, "playing");
    game.send("b", now, "playing");
    expect(game.warmup.advance(now)).toBe(true);
    expect(game.player("gone")?.state).toBe("out");
    expect(game.status()).toBe("playing");
  });

  it("does not play forever", () => {
    const game = startedGame("pump", ["a"]);
    let now = START;

    for (; now < START + 70_000 && game.status() === "playing"; now += 1000) {
      game.send("a", now, "playing", 1);
      game.warmup.advance(now);
    }
    expect(game.status()).toBe("finished");
  });

  it("ignores late, foreign and out-of-round messages", () => {
    const game = startedGame("pump", ["a", "b"]);

    expect(game.send("a", START, "playing", 50, { seq: 10 })).toBe(true);
    expect(game.send("a", START, "playing", 40, { seq: 9 })).toBe(false);
    expect(game.send("spectator", START, "playing", 40)).toBe(false);
    expect(game.send("b", START, "playing", 40, { roundId: "old" })).toBe(
      false,
    );
    expect(game.player("a")?.score).toBe(50);
    expect(game.player("b")?.score).toBe(0);
  });

  it("can be played again with a new seed", () => {
    const game = startedGame("moles", ["a"]);
    const first = present(game.warmup.toState().round);
    game.send("a", START + 16_000, "finished", 12);
    game.warmup.advance(START + 16_000);

    expect(game.warmup.startGame(["a", "b"], NOW + 60_000)).toBe(true);
    const second = present(game.warmup.toState().round);
    expect(second.id).not.toBe(first.id);
    expect(second.players).toEqual([
      { userId: "a", state: "playing", score: 0, x: 0, y: 0 },
      { userId: "b", state: "playing", score: 0, x: 0, y: 0 },
    ]);
  });
});
