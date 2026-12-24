import { expect, type Locator, type Page } from "@playwright/test";
import type { WarmupGameId, WarmupStatus } from "shared/model/warmup/warmup";

/** The channels keep flipping for 4.5 s before the TV shows the result. */
const DRAW_TIMEOUT_MS = 10_000;
/** Long enough for the countdown and a round that nobody plays. */
const ROUND_TIMEOUT_MS = 20_000;

export class WarmupPage {
  readonly page: Page;
  readonly tvLocator: Locator;
  readonly testCardLocator: Locator;
  readonly stageLocator: Locator;
  readonly drawButtonLocator: Locator;
  readonly startButtonLocator: Locator;
  readonly announcementLocator: Locator;
  readonly resultsLocator: Locator;
  /** The programme the TV stopped on, circled in the TV guide. */
  readonly currentProgramLocator: Locator;

  constructor(page: Page) {
    this.page = page;
    this.tvLocator = page.getByTestId("warmup-tv");
    this.testCardLocator = page.getByTestId("warmup-test-card");
    this.stageLocator = page.getByTestId("warmup-stage");
    this.drawButtonLocator = page.getByTestId("warmup-draw");
    this.startButtonLocator = page.getByTestId("warmup-start");
    this.announcementLocator = page.getByTestId("warmup-announcement");
    this.resultsLocator = page
      .getByTestId("warmup-results")
      .getByRole("listitem");
    this.currentProgramLocator = page.locator(
      '[data-testid^="warmup-program-"][aria-current="true"]',
    );
  }

  program(gameId: WarmupGameId) {
    return this.page.getByTestId(`warmup-program-${gameId}`);
  }

  async expectStatus(status: WarmupStatus, timeout?: number) {
    await expect(this.tvLocator).toHaveAttribute("data-status", status, {
      timeout,
    });
  }

  async startDraw() {
    await this.drawButtonLocator.click();
    await this.expectStatus("drawing");
  }

  async waitForResult() {
    await this.expectStatus("revealed", DRAW_TIMEOUT_MS);
  }

  async startGame() {
    await this.startButtonLocator.click();
    await this.expectStatus("playing");
  }

  async waitForRoundEnd() {
    await this.expectStatus("finished", ROUND_TIMEOUT_MS);
  }

  async toggleSkip(gameId: WarmupGameId) {
    await this.page.getByTestId(`warmup-skip-${gameId}`).click();
  }
}
