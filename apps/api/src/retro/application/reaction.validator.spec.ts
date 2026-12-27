import {
  MAX_CONFETTI_ANGLE,
  MAX_PLUS_COUNT,
} from "shared/model/retro/reactions";
import { isReaction } from "./reaction.validator";

const card = { type: "card", cardId: "card", x: 0.5, y: 1 };
const confetti = { type: "confetti", power: 0.4, angle: 0 };

describe("isReaction", () => {
  it.each([
    { type: "tomato", target: card },
    { type: "tomato", target: { type: "user", userId: "user" } },
    { type: "rose", target: { type: "screen", x: 0, y: 0.2 } },
    { type: "plus", count: 1 },
    { type: "plus", count: MAX_PLUS_COUNT },
    { type: "clap" },
    { ...confetti, angle: -MAX_CONFETTI_ANGLE },
    { type: "record" },
  ])("accepts %j", (reaction) => {
    expect(isReaction(reaction)).toBe(true);
  });

  it.each([
    ["nothing", null],
    ["a text", "tomato"],
    ["an unknown type", { type: "egg", target: card }],
    ["a type from the prototype of an object", { type: "constructor" }],
    ["a throw at nothing", { type: "tomato" }],
    ["a throw at an unknown target", { type: "rose", target: { type: "x" } }],
    [
      "a place outside the card",
      { type: "tomato", target: { ...card, x: 1.1 } },
    ],
    [
      "a place that is not a number",
      { type: "tomato", target: { ...card, y: Number.NaN } },
    ],
    [
      "a very long id",
      { type: "rose", target: { type: "user", userId: "x".repeat(101) } },
    ],
    ["no clicks", { type: "plus", count: 0 }],
    ["a part of a click", { type: "plus", count: 1.5 }],
    ["too many clicks", { type: "plus", count: MAX_PLUS_COUNT + 1 }],
    ["too strong confetti", { ...confetti, power: 2 }],
    ["confetti fired backwards", { ...confetti, angle: Math.PI }],
    ["a field that is not known", { type: "clap", text: "Hi" }],
    [
      "a field of a target that is not known",
      { type: "tomato", target: { ...card, text: "Hi" } },
    ],
  ])("rejects %s", (_, reaction) => {
    expect(isReaction(reaction)).toBe(false);
  });
});
