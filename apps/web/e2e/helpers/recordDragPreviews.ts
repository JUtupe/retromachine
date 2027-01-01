import type { Page } from "@playwright/test";

interface DragPreview {
  text: string;
  width: number;
  height: number;
}

/**
 * Notes what the page gives the browser as the picture of a drag, which is not
 * in the DOM any more once the drag has started. Returns a getter of the
 * previews so far, the oldest first.
 */
export const recordDragPreviews = async (page: Page) => {
  const previews: DragPreview[] = [];
  await page.exposeFunction("onDragPreview", (preview: DragPreview) => {
    previews.push(preview);
  });
  await page.evaluate(() => {
    const original = DataTransfer.prototype.setDragImage;
    DataTransfer.prototype.setDragImage = function (image, x, y) {
      const { width, height } = image.getBoundingClientRect();
      (
        window as unknown as { onDragPreview: (preview: unknown) => void }
      ).onDragPreview({ text: image.textContent ?? "", width, height });
      original.call(this, image, x, y);
    };
  });

  return () => previews;
};
