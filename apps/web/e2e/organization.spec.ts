import { randomUUID as uuid } from "node:crypto";
import { expect, test } from "../playwright/fixtures";
import {
  acceptTeamInvite,
  getInviteKey,
  postOrganization,
  postTeam,
} from "./helpers/api";
import { HomePage } from "./pages/HomePage";
import { OrganizationPage } from "./pages/OrganizationPage";

test("creates an organization and explains a wrong address", async ({
  firstUser,
  secondUser,
}) => {
  const taken = await postOrganization(secondUser);
  const organization = new OrganizationPage(firstUser.page);
  await new HomePage(firstUser.page).goto();
  await firstUser.page.getByTestId("user-menu-trigger").click();
  await firstUser.page
    .getByRole("menuitem", { name: "Załóż organizację" })
    .click();

  await organization.nameLocator.fill("Zespół Łódź");
  await expect(organization.slugLocator).toHaveValue("zespol-lodz");

  await organization.slugLocator.fill("admin");
  await organization.save();
  await expect(organization.slugErrorLocator).toContainText("zarezerwowany");

  await organization.slugLocator.fill(taken.slug);
  await organization.save();
  await expect(organization.slugErrorLocator).toContainText("zajęty");

  const slug = `e2e-${uuid()}`;
  await organization.slugLocator.fill(slug);
  await organization.save();

  await expect(firstUser.page).toHaveURL("/organization");
  await expect(organization.slugLocator).toHaveValue(slug);
  await expect(organization.member(firstUser.email)).toBeVisible();
  // The only owner can delete the organization but not leave it.
  await expect(firstUser.page.getByTestId("leave-organization")).toHaveCount(0);
  await expect(firstUser.page.getByTestId("delete-organization")).toBeVisible();
});

test("offers no new organizations when the server has them turned off", async ({
  firstUser: { page },
}) => {
  await page.route("**/users/@me", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      json: { ...(await response.json()), can_create_organization: false },
    });
  });

  await page.goto("/organization/create");

  await expect(page).toHaveURL("/");
  await page.getByTestId("user-menu-trigger").click();
  await expect(
    page.getByRole("menuitem", { name: "Stwórz zespół" }),
  ).toBeVisible();
  await expect(
    page.getByRole("menuitem", { name: "Załóż organizację" }),
  ).toHaveCount(0);
});

test("changes the name of the organization", async ({ firstUser }) => {
  await postOrganization(firstUser);
  const organization = new OrganizationPage(firstUser.page);
  await organization.goto();

  await organization.nameLocator.fill("Nordwind");
  await organization.save();
  await expect(firstUser.page.getByText("Zmiany zapisano")).toBeVisible();

  await firstUser.page.reload();
  await expect(organization.nameLocator).toHaveValue("Nordwind");
});

test("shows an SVG logo of the organization as a picture", async ({
  firstUser,
  secondUser,
}) => {
  await postOrganization(firstUser);
  const team = await postTeam(firstUser);
  const organization = new OrganizationPage(firstUser.page);
  await organization.goto();
  await expect(organization.nameLocator).toBeVisible();
  await expect(organization.logoLocator).toHaveCount(0);

  await organization.pickLogo("broken.svg", "image/svg+xml", "not a picture");
  await expect(
    firstUser.page.getByText("Nie udało się odczytać obrazka"),
  ).toBeVisible();

  await organization.pickLogo(
    "logo.svg",
    "image/svg+xml",
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 10"><rect width="20" height="10" fill="teal"/></svg>',
  );
  await expect(firstUser.page.getByText("Logo zapisano")).toBeVisible();
  // The size proves that the browser has loaded the picture from the API.
  const getSize = () =>
    organization.logoLocator.evaluate((image: HTMLImageElement) => [
      image.naturalWidth,
      image.naturalHeight,
    ]);
  await expect.poll(getSize).toEqual([256, 128]);

  await secondUser.page.goto(`/invitation/${getInviteKey(team)}`);
  await expect(
    secondUser.page.locator(
      '[data-slot="avatar-image"][src*="organization-logos"]',
    ),
  ).toBeVisible();

  await organization.removeLogo();
  await expect(organization.logoLocator).toHaveCount(0);
});

test("moving a team takes its members to the organization", async ({
  firstUser,
  secondUser,
}) => {
  const team = await postTeam(firstUser);
  await acceptTeamInvite(secondUser, team);
  await postOrganization(firstUser);
  const home = new HomePage(firstUser.page);
  await home.goto();
  const card = firstUser.page.getByTestId(`team-${team.name}`);
  const outside = firstUser.page.getByRole("heading", {
    name: "Poza organizacją",
  });
  await expect(outside).toBeVisible();

  await card.getByTestId("move-team").click();
  await new OrganizationPage(firstUser.page).confirmMoveTeam();
  await expect(outside).toHaveCount(0);
  await expect(card).toBeVisible();

  const organization = new OrganizationPage(firstUser.page);
  await organization.goto();
  await expect(organization.team(team.name)).toContainText("2 osoby");
  await expect(organization.member(secondUser.email)).toBeVisible();
});

test("explains who stops a team from being moved", async ({
  firstUser,
  secondUser,
}) => {
  const team = await postTeam(firstUser);
  await acceptTeamInvite(secondUser, team);
  await postOrganization(firstUser);
  await postOrganization(secondUser);
  const organization = new OrganizationPage(firstUser.page);
  await organization.goto();

  await organization.openMoveTeam();
  await organization.confirmMoveTeam();

  await expect(organization.moveConflictLocator).toContainText(
    secondUser.email,
  );
  await expect(organization.team(team.name)).toHaveCount(0);
});

test("a manager gives roles and removes members", async ({
  firstUser,
  secondUser,
}) => {
  await postOrganization(firstUser);
  const team = await postTeam(firstUser);
  await acceptTeamInvite(secondUser, team);
  const second = new OrganizationPage(secondUser.page);
  await second.goto();
  await expect(secondUser.page).toHaveURL("/");

  const first = new OrganizationPage(firstUser.page);
  await first.goto();
  await first.changeMemberRole(secondUser.email, "Administrator");
  await expect(
    first.member(secondUser.email).getByTestId("member-role-select"),
  ).toContainText("Administrator");

  await second.goto();
  await expect(second.member(firstUser.email)).toBeVisible();
  // An admin cannot manage the owner or delete the organization.
  await expect(
    second.member(firstUser.email).getByTestId("member-role-select"),
  ).toBeDisabled();
  await expect(secondUser.page.getByTestId("delete-organization")).toHaveCount(
    0,
  );

  await first.removeMember(secondUser.email);
  await expect(first.member(secondUser.email)).toHaveCount(0);
  await new HomePage(secondUser.page).goto();
  await expect(secondUser.page.getByText("Cisza w eterze")).toBeVisible();
});

test("a link tells about the organization and stops members of another one", async ({
  firstUser,
  secondUser,
}) => {
  const { name } = await postOrganization(firstUser);
  const team = await postTeam(firstUser);
  const link = `/invitation/${getInviteKey(team)}`;

  await secondUser.page.goto(link);
  await expect(
    secondUser.page.getByText(`Dołączysz też do organizacji ${name}.`),
  ).toBeVisible();

  await postOrganization(secondUser);
  await secondUser.page.reload();
  await expect(secondUser.page.getByTestId("invite-blocked")).toContainText(
    name,
  );
  await expect(secondUser.page.getByTestId("join-team-button")).toHaveCount(0);
});

test("leaving takes away the teams", async ({ firstUser, secondUser }) => {
  await postOrganization(firstUser);
  const team = await postTeam(firstUser);
  await acceptTeamInvite(secondUser, team);
  await new HomePage(secondUser.page).goto();
  await expect(secondUser.page.getByTestId(`team-${team.name}`)).toBeVisible();

  // Only managers can open the settings, where the organization is left.
  const first = new OrganizationPage(firstUser.page);
  await first.goto();
  await first.changeMemberRole(secondUser.email, "Administrator");
  await expect(
    first.member(secondUser.email).getByTestId("member-role-select"),
  ).toContainText("Administrator");
  const second = new OrganizationPage(secondUser.page);
  await second.goto();
  await second.leave();

  await expect(secondUser.page.getByText("Cisza w eterze")).toBeVisible();
});

test("deleting the organization keeps its teams", async ({ firstUser }) => {
  await postOrganization(firstUser);
  const team = await postTeam(firstUser);
  const organization = new OrganizationPage(firstUser.page);
  await organization.goto();

  await organization.delete();

  await expect(firstUser.page).toHaveURL("/");
  await expect(firstUser.page.getByTestId(`team-${team.name}`)).toBeVisible();
  await firstUser.page.getByTestId("user-menu-trigger").click();
  await expect(
    firstUser.page.getByRole("menuitem", { name: "Załóż organizację" }),
  ).toBeVisible();
});
