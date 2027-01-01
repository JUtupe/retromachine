type Box = Pick<DOMRect, "x" | "y" | "width" | "height">;
type Point = { x: number; y: number };

const fraction = (distance: number, size: number) =>
  size > 0 ? Math.min(Math.max(distance / size, 0), 1) : 0;

/**
 * Where the pointer should hold a preview that is smaller than its source: at
 * the same relative place, so a wide card caught by its right edge is still
 * held by the right edge.
 */
export const getRelativeOffset = (
  pointer: Point,
  source: Box,
  preview: Pick<Box, "width" | "height">,
): Point => ({
  x: fraction(pointer.x - source.x, source.width) * preview.width,
  y: fraction(pointer.y - source.y, source.height) * preview.height,
});

/** `getOffset` of `setCustomNativeDragPreview` for scaled down previews. */
export const preserveRelativeOffset =
  ({
    element,
    input,
  }: {
    element: HTMLElement;
    input: { clientX: number; clientY: number };
  }) =>
  ({ container }: { container: HTMLElement }) =>
    getRelativeOffset(
      { x: input.clientX, y: input.clientY },
      element.getBoundingClientRect(),
      container.getBoundingClientRect(),
    );
