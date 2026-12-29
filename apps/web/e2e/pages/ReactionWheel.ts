import { expect, type Locator, type Page } from "@playwright/test";
import type { ReactionType, ThrownThing } from "shared/model/retro/reactions";
import { waitForStableBox } from "../helpers/waitForStableBox";

/** The wheel with reactions and everything that they show on the page. */
export class ReactionWheel {
  readonly page: Page;
  readonly toggleLocator: Locator;
  readonly wheelLocator: Locator;
  readonly combosLocator: Locator;
  readonly applauseMeterLocator: Locator;
  readonly stuckRecordLocator: Locator;
  /** Avatars on the top bar: the others and me. */
  readonly avatarsLocator: Locator;

  constructor(page: Page) {
    this.page = page;
    this.toggleLocator = page.getByTestId("reactions-toggle");
    this.wheelLocator = page.getByTestId("reaction-wheel");
    this.combosLocator = page.getByTestId("reaction-combo");
    this.applauseMeterLocator = page.getByTestId("applause-meter");
    this.stuckRecordLocator = page.getByTestId("stuck-record");
    this.avatarsLocator = page.locator("[data-reaction-user]");
  }

  button(type: ReactionType) {
    return this.page.getByTestId(`reaction-${type}`);
  }

  async open() {
    await this.toggleLocator.click();
    await expect(this.wheelLocator).toBeVisible();
  }

  async expectButtonsCentered() {
    const offsets = await this.wheelLocator.evaluate((wheel) => {
      const center = (element: Element) => {
        const box = element.getBoundingClientRect();
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      };
      const holes = wheel.querySelectorAll(
        ".reaction-wheel-disc > svg > circle",
      );
      return Array.from(wheel.querySelectorAll("button"), (button, index) => {
        const hole = center(holes[index]);
        const point = center(button);
        return Math.hypot(point.x - hole.x, point.y - hole.y);
      });
    });
    expect(offsets).toHaveLength(6);
    expect(Math.max(...offsets)).toBeLessThan(1);
  }

  /** Opens it with the key, which also aims at `target`. */
  async aimAt(target: Locator) {
    await target.hover();
    await this.page.keyboard.press("r");
    await expect(this.wheelLocator).toBeVisible();
  }

  /** Presses the button and does not let go. */
  async hold(type: ReactionType) {
    await this.button(type).hover();
    await this.page.mouse.down();
  }

  async release() {
    await this.page.mouse.up();
  }

  /** Takes a thing from the wheel and drops it on the middle of `target`. */
  async dropOn(thing: ThrownThing, target: Locator) {
    const box = await waitForStableBox(target);
    if (!box) throw new Error("Nothing to throw at");
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await this.hold(thing);
    await this.page.mouse.move(x, y, { steps: 10 });
    await expect(target).toHaveAttribute("data-reaction-aimed");
    // A hand that has stopped drops the thing; a moving one would throw it.
    await this.page.waitForTimeout(150);
    await this.page.mouse.move(x + 1, y);
    await this.release();
    await expect(target).not.toHaveAttribute("data-reaction-aimed");
  }

  /** The corner is covered only when something fills the whole window. */
  async expectFlooded(isFlooded = true) {
    await expect
      .poll(() =>
        this.page
          .getByTestId("reaction-effects")
          .evaluate((canvas: HTMLCanvasElement) => {
            const corner = canvas
              .getContext("2d")
              ?.getImageData(2, canvas.height - 3, 1, 1);
            return corner?.data[3] === 255;
          }),
      )
      .toBe(isFlooded);
  }

  /** Stains are on cards; effects are what flies and what is on avatars. */
  async expectPainted(
    layer: "reaction-stains" | "reaction-effects",
    isPainted = true,
  ) {
    await expect
      .poll(() =>
        this.page.getByTestId(layer).evaluate((canvas: HTMLCanvasElement) => {
          const { width, height } = canvas;
          const image = canvas
            .getContext("2d")
            ?.getImageData(0, 0, width, height);
          return image?.data.some((value) => value > 0) ?? false;
        }),
      )
      .toBe(isPainted);
  }
}
