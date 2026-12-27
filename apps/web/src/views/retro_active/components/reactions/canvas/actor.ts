/** Something that is painted over the page for a while. */
export interface Actor {
  /** From the lowest; those on the page are also under the bars and panels. */
  layer: "page" | "stain" | "thing" | "air" | "show";
  /** Paints one frame; false when it is over. Times are in seconds. */
  draw: (
    context: CanvasRenderingContext2D,
    age: number,
    step: number,
  ) => boolean;
}

export const between = (min: number, max: number) =>
  min + Math.random() * (max - min);

export const pick = <Item>(items: readonly Item[]): Item =>
  items[Math.floor(Math.random() * items.length)];
