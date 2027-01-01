import { randomUUID as uuid } from "node:crypto";
import type { OrganizationResponse } from "shared/model/organization/organization.response";
import type { RetroCreateRequest } from "shared/model/retro/retro.request";
import type { TestUser } from "../../playwright/fixtures";

/**
 * Prepares data by calling the API, which takes milliseconds. Use the pages
 * only for what a test is about: every page load costs a second of CI.
 */

export type TeamResponse = {
  id: string;
  name: string;
  invite_key?: string;
};

export const apiUrl = (
  process.env.RETRO_WEB_API_URL ?? "http://localhost:3000/api/rest/v1"
).replace(/\/$/, "");

export const expectResponseOk = async (response: Response, action: string) => {
  if (response.ok) return;

  throw new Error(
    `Failed to ${action}: ${response.status} ${response.statusText} ${await response.text()}`,
  );
};

const post = async (
  user: TestUser,
  path: string,
  action: string,
  body?: unknown,
) => {
  const response = await fetch(`${apiUrl}/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${user.token}`,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  await expectResponseOk(response, action);
  return response;
};

export const postTeam = async (owner: TestUser): Promise<TeamResponse> => {
  const team = { name: uuid(), invite_key: uuid() };
  const response = await post(owner, "teams", "create team", team);
  return response.json() as Promise<TeamResponse>;
};

export const getInviteKey = (team: TeamResponse) => {
  if (!team.invite_key) throw new Error(`Team ${team.id} has no invite key`);
  return team.invite_key;
};

export const acceptTeamInvite = async (user: TestUser, team: TeamResponse) => {
  await post(
    user,
    `teams/link_invite/${getInviteKey(team)}/accept`,
    "accept team invite",
  );
};

export const postOrganization = async (
  owner: TestUser,
): Promise<OrganizationResponse> => {
  const id = uuid();
  const organization = { name: `Organizacja ${id}`, slug: `e2e-${id}` };
  const response = await post(
    owner,
    "organizations",
    "create organization",
    organization,
  );
  return response.json() as Promise<OrganizationResponse>;
};

export const postRetro = async (
  owner: TestUser,
  request: RetroCreateRequest,
): Promise<{ id: string }> => {
  const response = await post(owner, "retros", "create retro", request);
  return response.json() as Promise<{ id: string }>;
};
