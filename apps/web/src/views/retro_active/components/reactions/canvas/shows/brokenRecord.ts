import { clamp, TURN } from "@/views/retro_active/warmup/stage/painter";
import { type Actor, between } from "../actor";
import { smooth } from "./sprite";

/** Seconds: it spins up, gets stuck and falls to pieces. */
const JAM_AT = 0.85;
const BREAK_AT = 1.25;
const LIFETIME = 3.4;
const PIECE_COUNT = 9;
const GRAVITY = 1700;

const drawDisc = (context: CanvasRenderingContext2D, radius: number) => {
  const circle = (size: number) => {
    context.beginPath();
    context.arc(0, 0, radius * size, 0, TURN);
  };
  context.fillStyle = "#1f150f";
  circle(1);
  context.fill();
  context.strokeStyle = "#4b382b";
  context.lineWidth = radius * 0.012;
  for (let groove = 0.44; groove < 0.96; groove += 0.075) {
    circle(groove);
    context.stroke();
  }
  context.fillStyle = "rgb(255 255 255 / 0.12)";
  for (const side of [0, TURN / 2]) {
    context.beginPath();
    context.moveTo(0, 0);
    context.arc(0, 0, radius, side - 0.3, side + 0.25);
    context.fill();
  }
  context.fillStyle = "#c24e26";
  circle(0.38);
  context.fill();
  context.fillStyle = "#e2a73a";
  context.beginPath();
  context.arc(0, 0, radius * 0.38, -TURN / 4, TURN / 4);
  context.fill();
  context.fillStyle = "#fbf3e2";
  circle(0.06);
  context.fill();
};

/** Jagged lines from one place to the edge; neighbours share them. */
const createCracks = () => {
  const middle = { x: between(-0.12, 0.12), y: between(-0.12, 0.12) };
  return Array.from({ length: PIECE_COUNT }, (_, index) => {
    const angle = ((index + between(-0.28, 0.28)) / PIECE_COUNT) * TURN;
    const bend = (distance: number) => {
      const turned = angle + between(-0.16, 0.16);
      return {
        x: middle.x + Math.cos(turned) * distance,
        y: middle.y + Math.sin(turned) * distance,
      };
    };
    return {
      angle,
      points: [
        middle,
        bend(0.32),
        bend(0.62),
        // Past the edge: the disc itself ends it.
        { x: Math.cos(angle) * 1.05, y: Math.sin(angle) * 1.05 },
      ],
    };
  });
};

/** A huge record that spins faster and faster, jams and breaks. */
export const createBrokenRecord = (): Actor[] => {
  const cracks = createCracks();
  const pieces = cracks.map((crack, index) => {
    const next = cracks[(index + 1) % PIECE_COUNT];
    const end = next.angle + (index === PIECE_COUNT - 1 ? TURN : 0);
    return {
      crack,
      next,
      end,
      direction: (crack.angle + end) / 2,
      speed: between(280, 560),
      jump: between(260, 520),
      spin: between(-5, 5),
    };
  });

  const clipPiece = (
    context: CanvasRenderingContext2D,
    radius: number,
    { crack, next, end }: (typeof pieces)[number],
  ) => {
    context.beginPath();
    for (const { x, y } of crack.points) context.lineTo(x * radius, y * radius);
    context.arc(0, 0, radius * 1.05, crack.angle, end);
    for (const { x, y } of [...next.points].reverse()) {
      context.lineTo(x * radius, y * radius);
    }
    context.closePath();
    context.clip();
  };

  const drawCracks = (context: CanvasRenderingContext2D, radius: number) => {
    context.beginPath();
    for (const { points } of cracks) {
      points.forEach(({ x, y }, index) => {
        const reach = Math.min(1, 0.97 / Math.max(0.97, Math.hypot(x, y)));
        if (index === 0) context.moveTo(x * radius, y * radius);
        else context.lineTo(x * radius * reach, y * radius * reach);
      });
    }
    context.strokeStyle = "#fbf3e2";
    context.lineWidth = Math.max(1.5, radius * 0.012);
    context.stroke();
  };

  return [
    {
      layer: "show",
      draw: (context, age) => {
        const { innerWidth: width, innerHeight: height } = window;
        const radius = clamp(Math.min(width, height) * 0.3, 90, 260);
        const spun = Math.min(age, JAM_AT) ** 2 * 11;
        context.translate(width / 2, height * 0.46);

        if (age < BREAK_AT) {
          const arrival = smooth(age / 0.3);
          const isJammed = age > JAM_AT;
          const shake = isJammed ? Math.sin(age * 75) * 0.05 : 0;
          context.globalAlpha = arrival;
          context.scale(0.5 + arrival * 0.5, 0.5 + arrival * 0.5);
          context.rotate(spun + shake);
          drawDisc(context, radius);
          if (isJammed) drawCracks(context, radius);
          return true;
        }

        const time = age - BREAK_AT;
        for (const piece of pieces) {
          const direction = piece.direction + spun;
          context.save();
          context.translate(
            Math.cos(direction) * piece.speed * time,
            Math.sin(direction) * piece.speed * 0.6 * time -
              piece.jump * time +
              (GRAVITY * time * time) / 2,
          );
          // Around the middle of the piece and not of the whole record.
          const [x, y] = [
            Math.cos(direction) * radius * 0.6,
            Math.sin(direction) * radius * 0.6,
          ];
          context.translate(x, y);
          context.rotate(piece.spin * time);
          context.translate(-x, -y);
          context.rotate(spun);
          clipPiece(context, radius, piece);
          drawDisc(context, radius);
          context.restore();
        }
        return age < LIFETIME;
      },
    },
  ];
};
