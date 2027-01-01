import type { Locator, Page } from "@playwright/test";

/** The form of a new organization and the settings of an existing one. */
export class OrganizationPage {
  readonly page: Page;
  readonly nameLocator: Locator;
  readonly slugLocator: Locator;
  readonly slugErrorLocator: Locator;
  readonly moveConflictLocator: Locator;

  constructor(page: Page) {
    this.page = page;
    this.nameLocator = page.getByTestId("organization-name");
    this.slugLocator = page.getByTestId("organization-slug");
    this.slugErrorLocator = page.getByTestId("organization-slug-error");
    this.moveConflictLocator = page.getByTestId("move-team-conflict");
  }

  async goto() {
    await this.page.goto("/organization");
  }

  async gotoCreate() {
    await this.page.goto("/organization/create");
  }

  async save() {
    await this.page.getByTestId("save-organization").click();
  }

  member(email: string) {
    return this.page.locator(
      `[data-testid="organization-member"][data-email="${email}"]`,
    );
  }

  async changeMemberRole(email: string, roleLabel: string) {
    await this.member(email).getByTestId("member-role-select").click();
    await this.page.getByRole("option", { name: roleLabel }).click();
  }

  async removeMember(email: string) {
    await this.member(email).getByTestId("remove-organization-member").click();
    await this.confirm();
  }

  team(name: string) {
    return this.page.getByTestId(`organization-team-${name}`);
  }

  async openMoveTeam() {
    await this.page.getByTestId("open-move-team").click();
  }

  async confirmMoveTeam() {
    await this.page.getByTestId("confirm-move-team").click();
  }

  async leave() {
    await this.page.getByTestId("leave-organization").click();
    await this.confirm();
  }

  async delete() {
    await this.page.getByTestId("delete-organization").click();
    await this.confirm();
  }

  private async confirm() {
    await this.page.getByTestId("confirm-dialog-yes").click();
  }
}
