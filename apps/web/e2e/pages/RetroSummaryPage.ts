import type { Locator, Page } from "@playwright/test";

export class RetroSummaryPage {
  readonly page: Page;
  readonly headerLocator: Locator;
  readonly peopleLocator: Locator;
  readonly columnsLocator: Locator;
  readonly backButtonLocator: Locator;

  constructor(page: Page) {
    this.page = page;
    this.headerLocator = page.getByTestId("summary-header");
    this.peopleLocator = page.getByTestId("summary-person");
    this.columnsLocator = page.getByTestId("summary-column");
    this.backButtonLocator = page.getByRole("button", {
      name: "Powrót do listy zadań",
    });
  }

  actionPoint(text: string) {
    return this.page
      .getByTestId("summary-action-points")
      .getByTestId("card")
      .filter({ hasText: text });
  }
}
