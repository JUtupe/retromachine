import {
  getWholeTeamSize,
  type Reaction,
  TEAM_REACTION_PAUSE_MS,
  TEAM_REACTION_WINDOW_MS,
} from "shared/model/retro/reactions";
import type { User } from "shared/model/retro/retroRoom.interface";
import { RetroRoom } from "../domain/model/retroRoom.object";
import { REACTIONS_INTERVAL_MS, ReactionRelay } from "./reaction.relay";

const plus: Reaction = { type: "plus", count: 1 };
const clap: Reaction = { type: "clap" };
const record: Reaction = { type: "record" };

describe("ReactionRelay", () => {
  let relay: ReactionRelay;
  let send: jest.Mock;
  const room = new RetroRoom("room", "team", []);
  const other = new RetroRoom("other", "team", []);
  let ann: User;
  let bob: User;

  const passInterval = () => jest.advanceTimersByTime(REACTIONS_INTERVAL_MS);

  beforeEach(() => {
    jest.useFakeTimers();
    send = jest.fn();
    relay = new ReactionRelay();
    relay.connect(send);
    ann = { userId: "ann" } as User;
    bob = { userId: "bob" } as User;
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it("sends reactions of the whole team in one message, in order", () => {
    relay.add(room, ann, plus);
    relay.add(room, bob, clap);
    relay.add(room, ann, record);
    expect(send).not.toHaveBeenCalled();

    passInterval();

    expect(send.mock.calls).toEqual([
      [
        room,
        {
          reactions: [
            { userId: "ann", reaction: plus },
            { userId: "bob", reaction: clap },
            { userId: "ann", reaction: record },
          ],
          teamReactions: [],
        },
      ],
    ]);
  });

  it("sends each reaction once and is quiet when nobody reacts", () => {
    relay.add(room, ann, plus);
    passInterval();
    passInterval();
    expect(send).toHaveBeenCalledTimes(1);

    relay.add(room, ann, clap);
    passInterval();
    expect(send).toHaveBeenLastCalledWith(room, {
      reactions: [{ userId: "ann", reaction: clap }],
      teamReactions: [],
    });
    expect(jest.getTimerCount()).toBe(0);
  });

  it("sends nothing to a closed room and keeps the other ones going", () => {
    relay.add(room, ann, plus);
    relay.add(other, bob, clap);

    relay.stop(room);
    passInterval();

    expect(send.mock.calls).toEqual([
      [
        other,
        {
          reactions: [{ userId: "bob", reaction: clap }],
          teamReactions: [],
        },
      ],
    ]);
  });

  it("keeps one person from flooding the room, but not the others", () => {
    for (let i = 0; i < 50; i++) relay.add(room, ann, record);
    relay.add(room, bob, record);
    passInterval();

    const [, { reactions }] = send.mock.calls[0];
    const countOf = (userId: string) =>
      reactions.filter((it: { userId: string }) => it.userId === userId).length;
    expect(countOf("ann")).toBe(4);
    expect(countOf("bob")).toBe(1);
  });

  it("lets the same person react again after a while", () => {
    for (let i = 0; i < 50; i++) relay.add(room, ann, record);
    passInterval();
    relay.add(room, ann, record);
    passInterval();
    expect(send).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(1000);
    relay.add(room, ann, record);
    passInterval();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("never holds back somebody who clicks as fast as the web app sends", () => {
    const seconds = 10;
    for (let i = 0; i < seconds * 4; i++) {
      relay.add(room, ann, { type: "plus", count: 3 });
      jest.advanceTimersByTime(250);
    }
    const count = send.mock.calls.flatMap(([, { reactions }]) => reactions);
    expect(count).toHaveLength(seconds * 4);
  });

  describe("reactions of the whole team", () => {
    const tomato: Reaction = {
      type: "tomato",
      target: { type: "screen", x: 0.5, y: 0.5 },
    };
    let team: RetroRoom;

    /** `count` people in the room; the first one has two tabs. */
    const gather = (count: number) => {
      team = new RetroRoom("team-room", "team", []);
      const people = Array.from(
        { length: count },
        (_, index) => ({ userId: `person-${index}` }) as User,
      );
      people.forEach((person, index) => {
        team.connectedUsers.set(`socket-${index}`, person);
      });
      team.connectedUsers.set("second-tab", people[0]);
      return people;
    };
    const getTeamReactions = () => {
      passInterval();
      return send.mock.calls.flatMap(([, event]) => event.teamReactions);
    };

    it("starts when the last person joins, and only once", () => {
      const [first, second, third] = gather(3);
      relay.add(team, first, tomato);
      relay.add(team, first, tomato);
      relay.add(team, second, tomato);
      expect(getTeamReactions()).toEqual([]);

      relay.add(team, third, tomato);
      expect(getTeamReactions()).toEqual(["tomato"]);

      for (const person of [first, second, third]) {
        relay.add(team, person, tomato);
      }
      expect(getTeamReactions()).toEqual(["tomato"]);
    });

    it("needs the same reaction from everyone and leaves claps alone", () => {
      const [first, second] = gather(2);
      relay.add(team, first, tomato);
      relay.add(team, second, record);
      relay.add(team, first, clap);
      relay.add(team, second, clap);
      expect(getTeamReactions()).toEqual([]);
    });

    it("forgets those who reacted too long ago", () => {
      const [first, second] = gather(2);
      relay.add(team, first, tomato);
      jest.advanceTimersByTime(TEAM_REACTION_WINDOW_MS + 1);
      relay.add(team, second, tomato);
      expect(getTeamReactions()).toEqual([]);

      relay.add(team, first, tomato);
      expect(getTeamReactions()).toEqual(["tomato"]);
    });

    it("can be repeated after a pause, and another one needs no pause", () => {
      const people = gather(2);
      const everyone = (reaction: Reaction) => {
        for (const person of people) relay.add(team, person, reaction);
      };
      everyone(tomato);
      everyone(plus);
      expect(getTeamReactions()).toEqual(["tomato", "plus"]);

      jest.advanceTimersByTime(TEAM_REACTION_PAUSE_MS);
      everyone(tomato);
      expect(getTeamReactions()).toEqual(["tomato", "plus", "tomato"]);
    });

    it("is never for one person, and a big team need not be complete", () => {
      const [alone] = gather(1);
      relay.add(team, alone, tomato);
      expect(getTeamReactions()).toEqual([]);

      expect([1, 2, 3, 4, 5, 10].map(getWholeTeamSize)).toEqual([
        2, 2, 3, 4, 4, 8,
      ]);
    });

    it("does not mix up rooms", () => {
      const [first] = gather(2);
      relay.add(team, first, tomato);
      const [, second] = gather(2);
      relay.add(team, second, tomato);
      expect(getTeamReactions()).toEqual([]);
    });
  });
});
