import type { TeamReaction, ThrownThing } from "shared/model/retro/reactions";
import roseUrl from "@/assets/reactions/rose.svg?inline";
import tomatoUrl from "@/assets/reactions/tomato.svg?inline";
import { clamp, TURN } from "@/views/retro_active/warmup/stage/painter";
import { getDistance, type Point } from "../geometry";
import type { Landing } from "../targets";
import { type Actor, between } from "./actor";
import { createNameTag, type Person } from "./nameTag";
import { type Burst, createParticles } from "./particles";
import { createBrokenRecord } from "./shows/brokenRecord";
import { createCalmWash } from "./shows/calmWash";
import { createDisco } from "./shows/disco";
import { createFlood } from "./shows/flood";
import { createPlusBurst } from "./shows/plusBurst";
import { createRoseBed } from "./shows/roseBed";
import { createSprite } from "./shows/sprite";
import { createSplat } from "./splat";

/** Far above what one busy moment needs; keeps slow computers going. */
const MAX_ACTORS = 1500;
const LAYERS: readonly Actor["layer"][] = [
  "page",
  "stain",
  "thing",
  "air",
  "show",
];
/** A tab that has been slow for a moment goes on from where it was. */
const LONGEST_STEP = 0.05;
const FADE_SECONDS = 0.9;
/** A big thing flies in front of the page, a small one is next to it. */
const LANDED_SIZE = 38;
const UP = -TURN / 4;

/** How the thing left the hand. */
export interface ThrowOrigin extends Point {
  size: number;
  angle: number;
}

export interface Throw {
  thing: ThrownThing;
  from: ThrowOrigin;
  landing: Landing;
  person: Person;
  onLand: () => void;
}

export interface Effects {
  throwThing: (options: Throw) => void;
  burst: (options: Burst) => void;
  /** Takes the whole window for a few seconds. */
  playTeamShow: (type: TeamReaction) => void;
  destroy: () => void;
}

const createImage = (url: string) => {
  const image = new Image();
  image.src = url;
  return image;
};

const getContext = (canvas: HTMLCanvasElement) => {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported");
  return context;
};

export interface Canvases {
  /** Under the bars and panels: for what sticks to the page. */
  low: HTMLCanvasElement;
  /** Over everything. */
  high: HTMLCanvasElement;
}

/** Paints everything that flies and sticks, on canvases as big as the window. */
export const createEffects = (
  canvases: Canvases,
  { isCalm }: { isCalm: boolean },
): Effects => {
  const low = getContext(canvases.low);
  const high = getContext(canvases.high);
  const images = {
    tomato: createImage(tomatoUrl),
    rose: createImage(roseUrl),
  };

  let actors: { actor: Actor; age: number }[] = [];
  let frame = 0;
  let lastFrameAt = 0;

  const fitToWindow = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    for (const context of [low, high]) {
      context.canvas.width = Math.round(window.innerWidth * ratio);
      context.canvas.height = Math.round(window.innerHeight * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
  };

  const paint = (now: number) => {
    const step = Math.min(LONGEST_STEP, (now - lastFrameAt) / 1000);
    lastFrameAt = now;
    for (const context of [low, high]) {
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }

    const over = new Set<unknown>();
    // Things that land add new actors here, so go through a copy.
    const current = [...actors];
    for (const layer of LAYERS) {
      const context = layer === "page" ? low : high;
      for (const item of current) {
        if (item.actor.layer !== layer) continue;
        item.age += step;
        context.save();
        if (!item.actor.draw(context, item.age, step)) over.add(item);
        context.restore();
      }
    }
    actors = actors.filter((item) => !over.has(item));
    frame = actors.length > 0 ? requestAnimationFrame(paint) : 0;
  };

  const add = (added: Actor[]) => {
    for (const actor of added) {
      if (actors.length < MAX_ACTORS) actors.push({ actor, age: 0 });
    }
    if (frame === 0 && actors.length > 0) {
      lastFrameAt = performance.now();
      frame = requestAnimationFrame(paint);
    }
  };

  const burst = (options: Burst) => {
    const count = isCalm ? Math.ceil(options.count / 4) : options.count;
    add(createParticles({ ...options, count }));
  };

  /**
   * Keeps a stain on its card while the page is scrolled. It ends early when
   * the card disappears.
   */
  const createSticker = (
    { landing, person }: Throw,
    lifetime: number,
    tagOffset: number,
    draw: (context: CanvasRenderingContext2D, age: number) => void,
  ): Actor => {
    const drawTag = createNameTag(person);
    return {
      layer: landing.target.type === "user" ? "stain" : "page",
      draw: (context, age) => {
        const point = landing.getPoint();
        if (!point) return false;
        context.globalAlpha = clamp((lifetime - age) / FADE_SECONDS);

        context.save();
        context.translate(point.x, point.y);
        draw(context, age);
        context.restore();

        context.translate(point.x, point.y + tagOffset);
        drawTag(context, age, point.x);
        return age < lifetime;
      },
    };
  };

  const splash = (options: Throw, point: Point) => {
    const isSmall = options.landing.target.type === "user";
    const radius = isSmall ? 17 : between(29, 38);
    const drawSplat = createSplat(radius);
    add([createSticker(options, 5.4, radius + 12, drawSplat)]);
    burst({
      from: point,
      count: 16,
      shape: "drop",
      colors: ["#d93d24", "#ab2b18", "#f2745a"],
      direction: UP,
      spread: 2.6,
      speed: 360,
      gravity: 900,
      size: [2, 5.5],
      lifetime: [0.4, 0.9],
    });
  };

  const layRose = (options: Throw, point: Point) => {
    const isSmall = options.landing.target.type === "user";
    const size = isSmall ? 46 : 70;
    const tilt = between(-0.5, 0.5);
    add([
      createSticker(options, 5, isSmall ? 26 : 38, (context, age) => {
        const bounce = 1 + 0.3 * Math.exp(-age * 7) * Math.cos(age * 22);
        const sway = 0.14 * Math.exp(-age * 4) * Math.sin(age * 18);
        context.rotate(tilt + sway);
        context.scale(bounce, bounce);
        context.drawImage(images.rose, -size / 2, -size / 2, size, size);
      }),
    ]);
    burst({
      from: { x: point.x, y: point.y - 8 },
      count: 8,
      shape: "petal",
      colors: ["#e4608b", "#b93766", "#f39ab7"],
      direction: UP,
      spread: 1.7,
      speed: 150,
      gravity: 120,
      drag: 1.4,
      size: [3.5, 6],
      lifetime: [1.2, 2.2],
    });
  };

  const throwThing = (options: Throw) => {
    const { thing, from, landing, onLand } = options;
    let to = landing.getPoint() ?? from;
    const distance = getDistance(from, to);
    const duration = 0.34 + distance / 1500;
    const arc = 40 + distance * 0.22;
    const spin = (to.x < from.x ? -1 : 1) * between(5, 9);

    add([
      {
        layer: "air",
        draw: (context, age) => {
          to = landing.getPoint() ?? to;
          const part = clamp(age / duration);
          const height = Math.sin(part * Math.PI);
          const x = from.x + (to.x - from.x) * part;
          const y = from.y + (to.y - from.y) * part - height * arc;
          const size =
            from.size + (LANDED_SIZE - from.size) * part + height * 46;

          context.save();
          context.globalAlpha = 0.16;
          context.beginPath();
          context.ellipse(
            x,
            y + arc * 0.35 * height + size * 0.4,
            size * 0.36,
            size * 0.12,
            0,
            0,
            TURN,
          );
          context.fill();
          context.restore();

          context.translate(x, y);
          context.rotate(from.angle + spin * part);
          context.drawImage(images[thing], -size / 2, -size / 2, size, size);
          if (part < 1) return true;

          if (thing === "tomato") splash(options, to);
          else layRose(options, to);
          onLand();
          return false;
        },
      },
    ]);
  };

  const createTeamShow = (type: TeamReaction): Actor[] => {
    switch (type) {
      case "tomato":
        return createFlood(createSprite(images.tomato));
      case "rose":
        return createRoseBed(createSprite(images.rose));
      case "plus":
        return createPlusBurst();
      case "confetti":
        return createDisco(burst);
      case "record":
        return createBrokenRecord();
    }
  };

  const playTeamShow = (type: TeamReaction) =>
    add(isCalm ? createCalmWash(type) : createTeamShow(type));

  fitToWindow();
  window.addEventListener("resize", fitToWindow);

  return {
    throwThing,
    burst,
    playTeamShow,
    destroy: () => {
      window.removeEventListener("resize", fitToWindow);
      cancelAnimationFrame(frame);
      actors = [];
    },
  };
};
