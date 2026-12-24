import type { WarmupGameId } from "shared/model/warmup/warmup";
import type { GameFactory } from "../types";
import { createBabaJaga } from "./babaJaga";
import { createCoconuts } from "./coconuts";
import { createColorFloor } from "./colorFloor";
import { createCrank } from "./crank";
import { createJumpRope } from "./jumpRope";
import { createMoles } from "./moles";
import { createPancakes } from "./pancakes";
import { createPump } from "./pump";

export const GAMES: Record<WarmupGameId, GameFactory> = {
  pump: createPump,
  "baba-jaga": createBabaJaga,
  "jump-rope": createJumpRope,
  "color-floor": createColorFloor,
  crank: createCrank,
  pancakes: createPancakes,
  coconuts: createCoconuts,
  moles: createMoles,
};
