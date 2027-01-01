import { Page } from "@playwright/test";

export class HomePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto() {
    await this.page.goto("/");
  }

  receivedInvite(teamName: string) {
    return this.page.getByTestId(`received-invite-${teamName}`);
  }

  async acceptInvite(teamName: string) {
    await this.receivedInvite(teamName).getByTestId("accept-invite").click();
  }

  async declineInvite(teamName: string) {
    await this.receivedInvite(teamName).getByTestId("decline-invite").click();
    await this.page.getByTestId("confirm-dialog-yes").click();
  }

  async gotoEditTeam(teamName: string) {
    await this.page.getByTestId(`team-${teamName}`).scrollIntoViewIfNeeded();
    await this.page
      .getByTestId(`team-${teamName}`)
      .getByTestId("edit-team")
      .click();
  }

  async gotoTaskList(teamName: string) {
    await this.page.getByTestId(`team-${teamName}`).scrollIntoViewIfNeeded();
    await this.page
      .getByTestId(`team-${teamName}`)
      .getByTestId("task-list")
      .click();
  }

  async gotoPoker(teamName: string) {
    await this.page.getByTestId(`team-${teamName}`).scrollIntoViewIfNeeded();
    await this.page
      .getByTestId(`team-${teamName}`)
      .getByTestId("planning-poker")
      .click();
  }

  async gotoCreateRetro(teamName: string) {
    await this.page.getByTestId(`team-${teamName}`).scrollIntoViewIfNeeded();
    await this.page
      .getByTestId(`team-${teamName}`)
      .getByTestId("create-retro")
      .click();
  }

  async gotoCurrentRetro(teamName: string) {
    await this.page.getByTestId(`team-${teamName}`).scrollIntoViewIfNeeded();
    await this.page
      .getByTestId(`team-${teamName}`)
      .getByTestId("current-retro")
      .click();
  }
}
