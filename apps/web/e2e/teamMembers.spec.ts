import { expect, test } from "../playwright/fixtures";
import { createTeam } from "./helpers/retroSetup";
import { HomePage } from "./pages/HomePage";
import { TeamEditPage } from "./pages/team_form/TeamEditPage";

test("an invited user joins only after accepting", async ({
  firstUser,
  secondUser,
}) => {
  const { teamName } = await createTeam(firstUser);
  await new HomePage(firstUser.page).gotoEditTeam(teamName);
  const edit = new TeamEditPage(firstUser.page);
  await edit.waitForMembers();

  await edit.addMember(secondUser.email);
  const row = edit.memberRow(secondUser.email);
  await expect(row.getByTestId("invited-badge")).toBeVisible();

  const home = new HomePage(secondUser.page);
  await home.goto();
  await expect(home.receivedInvite(teamName)).toContainText("E2E First");
  const card = secondUser.page.getByTestId(`team-${teamName}`);
  await expect(card).toHaveCount(0);

  await home.acceptInvite(teamName);
  await expect(card).toBeVisible();
  await expect(home.receivedInvite(teamName)).toHaveCount(0);

  await firstUser.page.reload();
  await edit.waitForMembers();
  await expect(row).toBeVisible();
  await expect(row.getByTestId("invited-badge")).toHaveCount(0);
});

test("an invited user can decline", async ({ firstUser, secondUser }) => {
  const { teamName } = await createTeam(firstUser);
  await new HomePage(firstUser.page).gotoEditTeam(teamName);
  const edit = new TeamEditPage(firstUser.page);
  await edit.waitForMembers();
  await edit.addMember(secondUser.email);
  await expect(edit.memberRow(secondUser.email)).toBeVisible();

  const home = new HomePage(secondUser.page);
  await home.goto();
  await home.declineInvite(teamName);
  await expect(home.receivedInvite(teamName)).toHaveCount(0);
  await expect(secondUser.page.getByTestId(`team-${teamName}`)).toHaveCount(0);

  await firstUser.page.reload();
  await edit.waitForMembers();
  await expect(edit.memberRow(secondUser.email)).toHaveCount(0);
});

test("a withdrawn invitation cannot be accepted", async ({
  firstUser,
  secondUser,
}) => {
  const { teamName } = await createTeam(firstUser);
  await new HomePage(firstUser.page).gotoEditTeam(teamName);
  const edit = new TeamEditPage(firstUser.page);
  await edit.waitForMembers();
  await edit.addMember(secondUser.email);
  await expect(edit.memberRow(secondUser.email)).toBeVisible();
  const home = new HomePage(secondUser.page);
  await home.goto();
  await expect(home.receivedInvite(teamName)).toBeVisible();

  await edit.removeMember(secondUser.email);
  await expect(edit.memberRow(secondUser.email)).toHaveCount(0);
  await home.acceptInvite(teamName);

  await expect(
    secondUser.page.getByText("To zaproszenie nie jest już ważne"),
  ).toBeVisible();
  await expect(home.receivedInvite(teamName)).toHaveCount(0);
});

test("adding a duplicate email shows an error", async ({ firstUser }) => {
  const { teamName } = await createTeam(firstUser);
  await new HomePage(firstUser.page).gotoEditTeam(teamName);
  const edit = new TeamEditPage(firstUser.page);
  await edit.waitForMembers();

  await edit.addMember(firstUser.email);

  await expect(
    firstUser.page.getByText("Użytkownik o podanym adresie email już istnieje"),
  ).toBeVisible();
  await expect(edit.memberRow(firstUser.email)).toHaveCount(1);
});

test("letter case does not tell emails apart", async ({
  firstUser,
  secondUser,
}) => {
  const { teamName } = await createTeam(firstUser);
  await new HomePage(firstUser.page).gotoEditTeam(teamName);
  const edit = new TeamEditPage(firstUser.page);
  await edit.waitForMembers();

  await edit.addMember(secondUser.email.toUpperCase());
  await expect(edit.memberRow(secondUser.email)).toBeVisible();
  await expect(edit.newEmailLocator).toHaveValue("");

  await edit.addMember(secondUser.email.replace("e2e", "E2E"));
  await expect(
    firstUser.page.getByText("Ta osoba ma już zaproszenie do zespołu"),
  ).toBeVisible();
  await expect(edit.memberRow(secondUser.email)).toHaveCount(1);
});

test("unknown email becomes a pending invite", async ({ firstUser }) => {
  const { teamName } = await createTeam(firstUser);
  await new HomePage(firstUser.page).gotoEditTeam(teamName);
  const edit = new TeamEditPage(firstUser.page);
  await edit.waitForMembers();
  const email = `unknown-${Date.now()}@retromachina.test`;

  await edit.addMember(email);

  await expect(edit.memberRow(email)).toBeVisible();
  await expect(edit.newEmailLocator).toHaveValue("");
});

test("owner can promote and demote a member", async ({
  firstUser,
  secondUser,
}) => {
  const { teamName } = await createTeam(firstUser, secondUser);
  const card = secondUser.page.getByTestId(`team-${teamName}`);
  await new HomePage(secondUser.page).goto();
  await expect(card).toBeVisible();
  await expect(card.getByTestId("edit-team")).toHaveCount(0);
  await expect(card.getByTestId("create-retro")).toHaveCount(0);

  await new HomePage(firstUser.page).goto();
  await new HomePage(firstUser.page).gotoEditTeam(teamName);
  const edit = new TeamEditPage(firstUser.page);
  await edit.waitForMembers();
  const roleSelect = edit
    .memberRow(secondUser.email)
    .getByTestId("member-role-select");

  await edit.changeMemberRole(secondUser.email, "Administrator");
  await expect(roleSelect).toContainText("Administrator");

  await secondUser.page.reload();
  await expect(card.getByTestId("edit-team")).toBeVisible();
  await expect(card.getByTestId("create-retro")).toBeVisible();

  await edit.changeMemberRole(secondUser.email, "Użytkownik");
  await expect(roleSelect).toContainText("Użytkownik");

  await secondUser.page.reload();
  await expect(card).toBeVisible();
  await expect(card.getByTestId("edit-team")).toHaveCount(0);
  await expect(card.getByTestId("create-retro")).toHaveCount(0);
});

test("own role select is disabled and cannot be removed", async ({
  firstUser,
}) => {
  const { teamName } = await createTeam(firstUser);
  await new HomePage(firstUser.page).gotoEditTeam(teamName);
  const edit = new TeamEditPage(firstUser.page);
  await edit.waitForMembers();

  const row = edit.memberRow(firstUser.email);
  await expect(row.getByTestId("member-role-select")).toBeDisabled();
  await expect(row.getByTestId("remove-user")).toHaveCount(0);
});

test("owner removes a member and the team disappears for them", async ({
  firstUser,
  secondUser,
}) => {
  const { teamName } = await createTeam(firstUser, secondUser);
  await secondUser.page.goto("/");
  await expect(secondUser.page.getByTestId(`team-${teamName}`)).toBeVisible();

  await new HomePage(firstUser.page).goto();
  await new HomePage(firstUser.page).gotoEditTeam(teamName);
  const edit = new TeamEditPage(firstUser.page);
  await edit.waitForMembers();
  await edit.removeMember(secondUser.email);
  await expect(edit.memberRow(secondUser.email)).toHaveCount(0);

  await secondUser.page.reload();
  await expect(secondUser.page.getByTestId(`team-${teamName}`)).toHaveCount(0);
});

test("a plain member sees members read-only on the team edit page", async ({
  firstUser,
  secondUser,
}) => {
  const { teamName } = await createTeam(firstUser, secondUser);
  await new HomePage(firstUser.page).gotoEditTeam(teamName);
  const teamId = firstUser.page.url().match(/\/team\/([^/]+)/)?.[1];
  expect(teamId).toBeTruthy();

  // edit-team is hidden on Home for USER; check what direct URL access offers
  await secondUser.page.goto(`/team/${teamId}/edit`);
  const edit = new TeamEditPage(secondUser.page);
  await edit.waitForMembers();
  await expect(edit.memberRow(firstUser.email)).toBeVisible();
  await expect(
    edit.memberRow(firstUser.email).getByTestId("remove-user"),
  ).toHaveCount(0);
  await expect(
    edit.memberRow(firstUser.email).getByTestId("member-role-select"),
  ).toBeDisabled();
  await expect(
    edit.memberRow(secondUser.email).getByTestId("member-role-select"),
  ).toBeDisabled();
});
