export const STAGE_WIDTH = 400;
export const STAGE_HEIGHT = 300;
export const TURN = Math.PI * 2;

/** The games look the same by day and night, like a real TV show. */
export const COLORS = {
  cream: "#fbf3e2",
  ink: "#2a1d14",
  teal: "#2a7d6c",
  mustard: "#e2a73a",
  tangerine: "#c24e26",
  rust: "#a53f1c",
  walnut: "#8a5a3b",
  walnutDeep: "#6f4529",
  display: "#1f150f",
  amber: "#ffe1a0",
  mint: "#9fd8c6",
  sand: "#ebd3a0",
  metal: "#b9a98f",
  forest: "#24594e",
  pine: "#1d4a41",
  grass: "#8fae6a",
  grassDark: "#86a562",
  white: "#ffffff",
} as const;

export const clamp = (value: number, min = 0, max = 1) =>
  Math.max(min, Math.min(max, value));

type Point = readonly [x: number, y: number];

interface TextOptions {
  size: number;
  color: string;
  weight?: number;
  align?: CanvasTextAlign;
  outline?: string;
}

/** Draws in stage units (400 x 300), whatever the size of the TV. */
export const createPainter = (context: CanvasRenderingContext2D) => {
  const fill = (color: string) => {
    context.fillStyle = color;
    context.fill();
  };

  const stroke = (width: number, color: string) => {
    context.lineWidth = width;
    context.strokeStyle = color;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();
  };

  const setFont = (size: number, weight: number) => {
    context.font = `${weight} ${size}px "Rubik Variable", sans-serif`;
  };

  return {
    context,

    box: (
      x: number,
      y: number,
      width: number,
      height: number,
      color: string,
    ) => {
      context.fillStyle = color;
      context.fillRect(x, y, width, height);
    },

    roundBox: (
      x: number,
      y: number,
      width: number,
      height: number,
      radius: number | number[],
      color: string,
    ) => {
      context.beginPath();
      context.roundRect(x, y, width, height, radius);
      fill(color);
    },

    circle: (x: number, y: number, radius: number, color: string) => {
      context.beginPath();
      context.arc(x, y, Math.max(0, radius), 0, TURN);
      fill(color);
    },

    ellipse: (
      x: number,
      y: number,
      radiusX: number,
      radiusY: number,
      color: string,
    ) => {
      context.beginPath();
      context.ellipse(
        x,
        y,
        Math.max(0, radiusX),
        Math.max(0, radiusY),
        0,
        0,
        TURN,
      );
      fill(color);
    },

    polygon: (points: Point[], color: string) => {
      context.beginPath();
      for (const [x, y] of points) context.lineTo(x, y);
      context.closePath();
      fill(color);
    },

    line: (from: Point, to: Point, width: number, color: string) => {
      context.beginPath();
      context.moveTo(...from);
      context.lineTo(...to);
      stroke(width, color);
    },

    /** Strokes the path built by `trace`. */
    path: (width: number, color: string, trace: () => void) => {
      context.beginPath();
      trace();
      stroke(width, color);
    },

    text: (
      text: string | number,
      x: number,
      y: number,
      { size, color, weight = 700, align = "center", outline }: TextOptions,
    ) => {
      setFont(size, weight);
      context.textAlign = align;
      context.textBaseline = "middle";
      if (outline) {
        context.lineJoin = "round";
        context.lineWidth = size * 0.22;
        context.strokeStyle = outline;
        context.strokeText(String(text), x, y);
      }
      context.fillStyle = color;
      context.fillText(String(text), x, y);
    },

    measure: (text: string, size: number, weight: number) => {
      setFont(size, weight);
      return context.measureText(text).width;
    },

    /** Runs `draw` with its own transform, transparency and clipping. */
    isolated: (draw: () => void) => {
      context.save();
      draw();
      context.restore();
    },
  };
};

export type Painter = ReturnType<typeof createPainter>;
