import { useEffect, useRef } from "react";

const WIDTH = 140;
const HEIGHT = 105;
const FRAME_MS = 55;

/** Low contrast on purpose: full-screen flicker must not hurt anyone. */
const drawNoise = (context: CanvasRenderingContext2D, image: ImageData) => {
  for (let index = 0; index < image.data.length; index += 4) {
    const shade = 78 + Math.random() * 52;
    image.data[index] = shade + 6;
    image.data[index + 1] = shade;
    image.data[index + 2] = shade - 8;
    image.data[index + 3] = 255;
  }
  context.putImageData(image, 0, 0);
};

export function TvNoise({ isStill }: { isStill: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;

    const image = context.createImageData(WIDTH, HEIGHT);
    drawNoise(context, image);
    if (isStill) return;

    const interval = setInterval(() => drawNoise(context, image), FRAME_MS);
    return () => clearInterval(interval);
  }, [isStill]);

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      className="size-full [image-rendering:pixelated]"
    />
  );
}
