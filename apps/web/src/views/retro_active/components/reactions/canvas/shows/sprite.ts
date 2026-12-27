import { clamp } from "@/views/retro_active/warmup/stage/painter";

/** Draws a picture with its middle at (0, 0). */
export type Sprite = (context: CanvasRenderingContext2D, size: number) => void;

/** Twice as many pixels as the biggest one needs. */
const RESOLUTION = 320;

/**
 * An SVG would be painted from its curves each time, which is too slow for
 * dozens of them in every frame.
 */
export const createSprite = (image: HTMLImageElement): Sprite => {
  const canvas = document.createElement("canvas");
  canvas.width = RESOLUTION;
  canvas.height = RESOLUTION;
  canvas.getContext("2d")?.drawImage(image, 0, 0, RESOLUTION, RESOLUTION);
  return (context, size) =>
    context.drawImage(canvas, -size / 2, -size / 2, size, size);
};

/** From 0 to 1 with a soft start and end. */
export const smooth = (value: number) => {
  const part = clamp(value);
  return part * part * (3 - 2 * part);
};
