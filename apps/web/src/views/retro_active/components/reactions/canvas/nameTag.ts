import { COLORS, clamp, TURN } from "@/views/retro_active/warmup/stage/painter";

export interface Person {
  name: string;
  avatarUrl: string | null;
}

const HEIGHT = 26;
const HEAD = 10;
const LIFETIME = 1.9;
const FONT = '500 13px "Rubik Variable", sans-serif';

const loadAvatar = (url: string | null) => {
  if (!url) return null;
  const image = new Image();
  image.src = url;
  return image;
};

/** Who did it, on a pill with its top in the middle at (0, 0). */
export const createNameTag = ({ name, avatarUrl }: Person) => {
  const avatar = loadAvatar(avatarUrl);

  return (context: CanvasRenderingContext2D, age: number, centerX: number) => {
    if (age > LIFETIME) return;
    context.font = FONT;
    const width = context.measureText(name).width + HEAD * 2 + 21;
    // Next to the edge of the window it moves aside to stay readable.
    const x =
      clamp(centerX, width / 2 + 8, window.innerWidth - width / 2 - 8) -
      centerX -
      width / 2;

    context.globalAlpha *= clamp(age / 0.2) * clamp((LIFETIME - age) / 0.4);
    context.fillStyle = COLORS.display;
    context.beginPath();
    context.roundRect(x, 0, width, HEIGHT, HEIGHT / 2);
    context.fill();
    context.fillStyle = COLORS.amber;
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.fillText(name, x + HEAD * 2 + 10, HEIGHT / 2 + 1);

    const [headX, headY] = [x + HEAD + 3, HEIGHT / 2];
    context.beginPath();
    context.arc(headX, headY, HEAD, 0, TURN);
    if (avatar?.complete && avatar.naturalWidth > 0) {
      context.clip();
      context.drawImage(avatar, headX - HEAD, headY - HEAD, HEAD * 2, HEAD * 2);
      return;
    }
    context.fillStyle = COLORS.mustard;
    context.fill();
    context.fillStyle = COLORS.ink;
    context.textAlign = "center";
    context.fillText(
      Array.from(name.trim())[0]?.toLocaleUpperCase() ?? "?",
      headX,
      headY + 1,
    );
  };
};
