import { expect, type Page } from "@playwright/test";
import type { TestUser } from "../../playwright/fixtures";
import { HomePage } from "../pages/HomePage";
import { acceptTeamInvite, postRetro, postTeam } from "./api";

const COLUMNS = [
  { name: "First", desc: "First description" },
  { name: "Second", desc: "Second description" },
];

const postTeamWithMembers = async (owner: TestUser, members: TestUser[]) => {
  const team = await postTeam(owner);
  for (const member of members) await acceptTeamInvite(member, team);
  return team;
};

/**
 * Creates a team of `owner` that `members` have joined through its invitation
 * link (with the USER role), and opens the home page of the owner.
 */
export async function createTeam(
  owner: TestUser,
  ...members: TestUser[]
): Promise<{ teamId: string; teamName: string }> {
  const team = await postTeamWithMembers(owner, members);
  await new HomePage(owner.page).goto();
  await expect(owner.page.getByTestId(`team-${team.name}`)).toBeVisible();
  return { teamId: team.id, teamName: team.name };
}

/**
 * Creates a team like `createTeam` and starts its retro, without a warmup and
 * with the columns "First" and "Second". Only the owner opens it; the others
 * can do it with `joinRetro`.
 */
export async function startRetro(
  owner: TestUser,
  ...members: TestUser[]
): Promise<{ teamName: string; retroId: string }> {
  const team = await postTeamWithMembers(owner, members);
  const retro = await postRetro(owner, {
    teamId: team.id,
    warmup: { mode: "none" },
    columns: COLUMNS,
  });
  await joinRetro(owner.page, retro.id);
  return { teamName: team.name, retroId: retro.id };
}

/** Opens a running retro. */
export async function joinRetro(page: Page, retroId: string) {
  await page.goto(`/retro/${retroId}/reflection`);
  await expect(page.getByTestId("retro-toolbar")).toBeVisible();
}
