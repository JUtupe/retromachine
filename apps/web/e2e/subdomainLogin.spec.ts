import { expect, test } from "../playwright/fixtures";
import { getInviteKey, postTeam } from "./helpers/api";

// The cookie does not reach this address, as browsers take it for another site,
// so the answers about the session are made up. CORS is checked for real.
const SUBDOMAIN = "http://nordwind.localhost:8080";

test("signing in on a subdomain leads back to it", async ({
  page,
  firstUser,
}) => {
  const session = {
    access_token: firstUser.token,
    expires_at: Date.now() + 60 * 60 * 1000,
  };
  let signedIn = false;
  await page.route("**/google/login?**", (route) => {
    signedIn = true;
    return route.fulfill({
      headers: {
        "Access-Control-Allow-Origin": "http://localhost:8080",
        "Access-Control-Allow-Credentials": "true",
      },
      json: { ...session, is_new_user: false, return_to: SUBDOMAIN },
    });
  });
  await page.route("**/auth/refresh", (route) =>
    route.fulfill({
      status: signedIn ? 200 : 401,
      headers: {
        "Access-Control-Allow-Origin": new URL(page.url()).origin,
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Headers": "x-requested-with",
      },
      json: signedIn ? session : {},
    }),
  );

  await page.goto(`${SUBDOMAIN}/team/create`);
  await expect(page).toHaveURL(`${SUBDOMAIN}/signin`);
  await expect(page.getByRole("link", { name: /Google/ })).toHaveAttribute(
    "href",
    new RegExp(`return_to=${encodeURIComponent(SUBDOMAIN)}$`),
  );

  await page.goto("/loading?code=oauth-secret&state=oauth-state");

  await expect(page).toHaveURL(`${SUBDOMAIN}/team/create`);
  await expect(page.getByTestId("team-name")).toBeVisible();
});

test("a member is taken to the address of the organization", async ({
  page,
  firstUser,
  secondUser,
}) => {
  const session = {
    access_token: firstUser.token,
    expires_at: Date.now() + 60 * 60 * 1000,
  };
  await page.route("**/auth/refresh", (route) =>
    route.fulfill({
      headers: {
        "Access-Control-Allow-Origin": new URL(page.url()).origin,
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Headers": "x-requested-with",
      },
      json: session,
    }),
  );
  await page.route("**/users/@me", async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    const response = await route.fetch();
    await route.fulfill({
      response,
      json: { ...(await response.json()), web_origin: SUBDOMAIN },
    });
  });

  await page.goto("/team/create?from=link");

  await expect(page).toHaveURL(`${SUBDOMAIN}/team/create?from=link`);
  await expect(page.getByTestId("team-name")).toBeVisible();

  // An invitation opens anywhere, as it may lead to another organization.
  const invitation = `/invitation/${getInviteKey(await postTeam(secondUser))}`;
  await page.goto(invitation);
  await expect(page.getByTestId("join-team-button")).toBeVisible();
  await expect(page).toHaveURL(invitation);
});

test("the address of an organization asks guests to sign in", async ({
  page,
}) => {
  await page.goto(SUBDOMAIN);

  await expect(page).toHaveURL(`${SUBDOMAIN}/signin`);
});
