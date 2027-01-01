import { randomUUID as uuid } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, test } from "../playwright/fixtures";
import { toRouteTemplate } from "../src/analytics/routes";
import { createTeam, joinRetro, startRetro } from "./helpers/retroSetup";
import { BoardPage } from "./pages/BoardPage";
import { HomePage } from "./pages/HomePage";
import { InvitationAcceptPage } from "./pages/InvitationAcceptPage";
import { PokerPage } from "./pages/PokerPage";
import { ReactionWheel } from "./pages/ReactionWheel";
import { RetroActivePage } from "./pages/RetroActivePage";
import { RetroCreatePage } from "./pages/RetroCreatePage";
import { TeamCreatePage } from "./pages/team_form/TeamCreatePage";

const MEASUREMENT_ID = "G-E2ETEST";
const CONSENT_KEY = "retromachina:analytics-consent";

/**
 * Serves the app the way a production build with a measurement id does.
 * Nothing reaches Google: its script is replaced with an empty one.
 */
async function enableAnalytics(page: Page) {
  const googleRequests: string[] = [];
  await page.route(
    (url) => /google-analytics\.com|googletagmanager\.com/.test(url.hostname),
    (route) => {
      googleRequests.push(route.request().url());
      return route.fulfill({ contentType: "text/javascript", body: "" });
    },
  );
  // The tag is added in the page: Chromium does not let a document fulfilled
  // by page.route() call the API on localhost.
  await page.addInitScript((measurementId) => {
    new MutationObserver((_, observer) => {
      if (!document.head) return;
      observer.disconnect();
      const meta = document.createElement("meta");
      meta.name = "ga-measurement-id";
      meta.content = measurementId;
      document.head.append(meta);
    }).observe(document, { childList: true, subtree: true });
  }, MEASUREMENT_ID);
  return googleRequests;
}

/** Everything handed over to gtag.js since the page was loaded. */
const readCommands = (page: Page): Promise<unknown[][]> =>
  page.evaluate(() =>
    (window.dataLayer ?? []).map((entry) =>
      Array.from(entry as ArrayLike<unknown>),
    ),
  );

const readEvents = async (page: Page) =>
  (await readCommands(page))
    .filter(([command]) => command === "event")
    .map(([, name]) => name);

/** What was sent with every event called `name`. */
const readParams = async (page: Page, name: string) =>
  (await readCommands(page))
    .filter(([command, event]) => command === "event" && event === name)
    .map(([, , params]) => params);

const acceptAnalytics = async (page: Page) => {
  await enableAnalytics(page);
  await page.addInitScript(
    (key) => localStorage.setItem(key, "granted"),
    CONSENT_KEY,
  );
};

const readPages = async (page: Page) =>
  (await readCommands(page))
    .filter(([command]) => command === "set")
    .map(([, params]) => (params as { page_location: string }).page_location);

test.describe("route templates", () => {
  for (const [pathname, template] of [
    ["/", "/"],
    ["/team/create", "/team/create"],
    ["/team/3f0c/board", "/team/:teamId/board"],
    ["/3f0c/poker", "/:teamId/poker"],
    ["/invitation/secret-key", "/invitation/:inviteKey"],
    ["/retro/create", "/retro/create"],
    ["/retro/3f0c/vote", "/retro/:retroId/vote"],
    ["/retro/3f0c/summary", "/retro/:retroId/summary"],
    ["/retro/3f0c/unknown-stage", "/404"],
    ["/someone@example.com", "/404"],
  ]) {
    test(`${pathname} is reported as ${template}`, () => {
      expect(toRouteTemplate(pathname)).toBe(template);
    });
  }
});

test.describe("cookie consent", () => {
  test("is not requested when analytics is not configured", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("link", { name: "Polityka prywatności" }).last(),
    ).toBeVisible();

    await expect(page.getByTestId("cookie-consent")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Ustawienia cookies" }),
    ).toHaveCount(0);
  });

  test("loads nothing before the decision or after a refusal", async ({
    page,
  }) => {
    const googleRequests = await enableAnalytics(page);
    await page.goto("/");
    await expect(page.getByTestId("cookie-consent")).toBeInViewport({
      ratio: 1,
    });
    expect(await readCommands(page)).toEqual([]);

    await page.getByRole("button", { name: "Odrzucam" }).click();
    await expect(page.getByTestId("cookie-consent")).toHaveCount(0);

    await page.goto("/privacy");
    await expect(
      page.getByRole("button", { name: "Ustawienia cookies" }),
    ).toBeVisible();
    await expect(page.getByTestId("cookie-consent")).toHaveCount(0);
    expect(await readCommands(page)).toEqual([]);
    expect(googleRequests).toEqual([]);
  });

  test("starts analytics once accepted and remembers it", async ({ page }) => {
    const googleRequests = await enableAnalytics(page);
    await page.goto("/signin?code=oauth-secret");
    await page.getByRole("button", { name: "Akceptuję" }).click();

    await expect.poll(() => googleRequests).toHaveLength(1);
    expect(googleRequests[0]).toContain(`id=${MEASUREMENT_ID}`);
    expect(await readEvents(page)).toEqual(["page_view"]);
    expect(new Set(await readPages(page))).toEqual(
      new Set(["http://localhost:8080/signin"]),
    );
    expect(JSON.stringify(await readCommands(page))).not.toContain(
      "oauth-secret",
    );

    await page.reload();
    await expect.poll(() => googleRequests).toHaveLength(2);
    await expect(page.getByTestId("cookie-consent")).toHaveCount(0);
  });

  test("can be withdrawn, which removes the cookies", async ({
    page,
    context,
  }) => {
    await enableAnalytics(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Akceptuję" }).click();
    await expect.poll(() => readEvents(page)).toEqual(["page_view"]);
    await context.addCookies([
      { name: "_ga", value: "GA1.1.1.1", url: "http://localhost:8080" },
      { name: "_ga_E2ETEST", value: "GS1.1", url: "http://localhost:8080" },
      { name: "_other", value: "kept", url: "http://localhost:8080" },
    ]);

    await page.getByRole("button", { name: "Ustawienia cookies" }).click();
    await page.getByRole("button", { name: "Odrzucam" }).click();

    await expect(page.getByTestId("cookie-consent")).toHaveCount(0);
    expect((await context.cookies()).map(({ name }) => name)).toEqual([
      "_other",
    ]);
    expect(
      await page.evaluate((id) => window[`ga-disable-${id}`], MEASUREMENT_ID),
    ).toBe(true);

    await page
      .getByRole("link", { name: "Polityka prywatności" })
      .last()
      .click();
    await expect(page).toHaveURL("/privacy");
    expect(await readEvents(page)).toEqual(["page_view"]);
  });
});

test.describe("guest", () => {
  test("is reported on the landing page with the campaign of the link", async ({
    page,
  }) => {
    await enableAnalytics(page);
    await page.goto(
      "/?utm_source=newsletter&utm_campaign=spring&utm_medium=a@b.test&ref=secret",
    );
    await page.getByRole("button", { name: "Akceptuję" }).click();
    await page
      .getByRole("link", { name: "Zacznij retro za darmo" })
      .first()
      .click();
    await expect(page).toHaveURL("/signin");

    await expect
      .poll(() => readEvents(page))
      .toEqual(["page_view", "cta_clicked", "page_view"]);
    expect(await readParams(page, "cta_clicked")).toEqual([
      { placement: "intro" },
    ]);
    expect([...new Set(await readPages(page))]).toEqual([
      "http://localhost:8080/?utm_source=newsletter&utm_campaign=spring",
      "http://localhost:8080/signin",
    ]);
  });

  for (const [isNewUser, event] of [
    [true, "sign_up"],
    [false, "login"],
  ] as const) {
    test(`${event} is reported when is_new_user is ${isNewUser}`, async ({
      page,
      firstUser,
    }) => {
      await acceptAnalytics(page);
      await page.route("**/google/login?**", (route) =>
        route.fulfill({
          headers: {
            "Access-Control-Allow-Origin": "http://localhost:8080",
            "Access-Control-Allow-Credentials": "true",
          },
          json: {
            access_token: firstUser.token,
            expires_at: Date.now() + 60 * 60 * 1000,
            is_new_user: isNewUser,
          },
        }),
      );
      await page.goto("/loading?code=oauth-secret&state=oauth-state");
      await expect(page).toHaveURL("/");

      await expect
        .poll(() => readEvents(page))
        .toEqual(["page_view", event, "page_view"]);
      // Signed-in users see their teams on "/", not the landing page.
      expect([...new Set(await readPages(page))]).toEqual([
        "http://localhost:8080/loading",
        "http://localhost:8080/home",
      ]);
    });
  }
});

test.describe("signed-in user", () => {
  test.use({ permissions: ["clipboard-write", "clipboard-read"] });

  test("can change the consent in settings and keeps it after signing out", async ({
    firstUser: { page },
  }) => {
    await enableAnalytics(page);
    // Only the consent matters here, so the session does not really end.
    await page.route("**/auth/logout", (route) =>
      route.fulfill({
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "http://localhost:8080",
          "Access-Control-Allow-Credentials": "true",
          "Access-Control-Allow-Headers": "x-requested-with",
        },
      }),
    );
    await page.goto("/");
    await page.getByRole("button", { name: "Odrzucam" }).click();

    await page.getByTestId("user-menu-trigger").click();
    await page.getByRole("menuitem", { name: "Ustawienia" }).click();
    const consentSwitch = page.getByRole("switch", { name: /Statystyki/ });
    await expect(consentSwitch).not.toBeChecked();
    await consentSwitch.click();
    await expect(consentSwitch).toBeChecked();
    await expect.poll(() => readEvents(page)).toEqual(["page_view"]);
    await page.getByRole("button", { name: "Zamknij" }).click();

    await page.getByTestId("user-menu-trigger").click();
    await page.getByRole("menuitem", { name: "Wyloguj" }).click();
    await expect(page).toHaveURL("/signin");
    expect(
      await page.evaluate((key) => localStorage.getItem(key), CONSENT_KEY),
    ).toBe("granted");
  });

  test("reports product events without names or ids", async ({
    firstUser,
    secondUser,
  }) => {
    test.slow();
    const commands: unknown[][] = [];
    for (const { page } of [firstUser, secondUser]) {
      await acceptAnalytics(page);
    }

    // Through the pages, not the API: the events come from the app.
    const teamName = uuid();
    const teamCreate = new TeamCreatePage(firstUser.page);
    await teamCreate.goto();
    await teamCreate.fillTeamName(teamName);
    await teamCreate.generateInvitationLink();
    const invitationLink = await teamCreate.copyInvitationLink();
    await teamCreate.saveTeam();
    await expect(firstUser.page).toHaveURL("/");
    await secondUser.page.goto(invitationLink);
    await new InvitationAcceptPage(secondUser.page).acceptInvitation();
    await expect(secondUser.page).toHaveURL(/\/.*\/board/);
    await expect
      .poll(() => readEvents(firstUser.page))
      .toContain("team_created");
    await expect
      .poll(() => readEvents(secondUser.page))
      .toContain("team_joined");
    const teamId = secondUser.page.url().match(/\/team\/([^/]+)\//)?.[1] ?? "";
    commands.push(
      ...(await readCommands(firstUser.page)),
      ...(await readCommands(secondUser.page)),
    );

    await new HomePage(firstUser.page).gotoCreateRetro(teamName);
    await new RetroCreatePage(firstUser.page).createRetro();
    await expect(firstUser.page).toHaveURL(/\/retro\/.+\/reflection/);
    const retroId = firstUser.page.url().match(/\/retro\/([^/]+)\//)?.[1] ?? "";
    expect(retroId).not.toBe("");
    await expect
      .poll(() => readParams(firstUser.page, "retro_started"))
      .toEqual([
        {
          warmup: "none",
          template: expect.stringMatching(/^\d+$/),
          columns: expect.any(Number),
        },
      ]);

    const retro = new RetroActivePage(firstUser.page);
    await retro.createCard("Confidential card");
    await retro.gotoStage("group");
    // Who comes later is counted in the current stage, not in the first one.
    await secondUser.page.goto(`/retro/${retroId}`);
    await expect(secondUser.page).toHaveURL(`/retro/${retroId}/group`);
    await expect(secondUser.page.getByTestId("retro-toolbar")).toBeVisible();
    expect(await readPages(secondUser.page)).not.toContain(
      "http://localhost:8080/retro/:retroId/reflection",
    );
    await retro.gotoStage("vote");
    await retro.gotoStage("discuss");
    await retro.finishRetro();
    for (const { page } of [firstUser, secondUser]) {
      await expect(page).toHaveURL(`/retro/${retroId}/summary`);
    }
    expect(await readParams(firstUser.page, "retro_joined")).toEqual([
      { stage: "reflection" },
    ]);
    expect(await readParams(secondUser.page, "retro_joined")).toEqual([
      { stage: "group" },
    ]);
    // The team is counted once, by the person who runs the retro.
    expect(await readParams(firstUser.page, "retro_stage_changed")).toEqual([
      { stage: "group" },
      { stage: "vote" },
      { stage: "discuss" },
    ]);
    expect(await readParams(firstUser.page, "retro_ended")).toEqual([
      { participants: 2, cards: 1, action_points: 0 },
    ]);
    const memberEvents = await readEvents(secondUser.page);
    expect(memberEvents).not.toContain("retro_stage_changed");
    expect(memberEvents).not.toContain("retro_ended");

    commands.push(
      ...(await readCommands(firstUser.page)),
      ...(await readCommands(secondUser.page)),
    );
    const sent = JSON.stringify(commands);
    expect(sent).toContain("/invitation/:inviteKey");
    expect(teamId).not.toBe("");
    for (const secret of [teamName, teamId, retroId, "Confidential"]) {
      expect(sent).not.toContain(secret);
    }
    // No id of any kind, including the invite key.
    expect(sent).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/);
  });

  test("counts the cards of everyone in a retro ended during reflection", async ({
    firstUser,
    secondUser,
  }) => {
    await acceptAnalytics(firstUser.page);
    const { retroId } = await startRetro(firstUser, secondUser);
    await joinRetro(secondUser.page, retroId);
    await new RetroActivePage(secondUser.page).createCard("Not mine");

    const retro = new RetroActivePage(firstUser.page);
    // The owner cannot see the card yet, but the team has one.
    await expect(retro.nextStageButtonLocator).toBeEnabled();
    await expect(retro.cardWithText("Not mine")).toHaveCount(0);
    await retro.finishRetro();

    expect(await readParams(firstUser.page, "retro_ended")).toEqual([
      { participants: 2, cards: 1, action_points: 0 },
    ]);
  });

  test("reports the use of poker, tasks and reactions", async ({
    firstUser,
  }) => {
    test.slow();
    const { page } = firstUser;
    await acceptAnalytics(page);
    const { teamId, teamName } = await createTeam(firstUser);

    const poker = new PokerPage(page);
    await poker.goto(teamId);
    await poker.selectCard("8");
    await poker.revealCards();
    await expect(poker.resultLocator).toBeVisible();
    await poker.revealCards();
    await poker.createDeck("Confidential deck", "1, 2, 3");
    await poker.clearTable();
    await poker.selectCard("2");
    await poker.revealCards();
    await expect(poker.resultLocator).toBeVisible();
    expect(await readParams(page, "poker_revealed")).toEqual([
      { deck: "standard", participants: 1 },
      { deck: "custom", participants: 1 },
    ]);
    const commands = await readCommands(page);

    const board = new BoardPage(page);
    await board.goto(teamId);
    await board.addTask(0, "Confidential task");
    await board.moveTask("Confidential task", 1);
    const boardEvents = await readEvents(page);
    expect(boardEvents).toContain("task_created");
    expect(boardEvents).toContain("task_moved");
    commands.push(...(await readCommands(page)));

    const { retroId } = await startRetro(firstUser);
    const retro = new RetroActivePage(page);
    // There is nothing to group without a card.
    await retro.createCard("Confidential card");
    await retro.gotoStage("group");
    const wheel = new ReactionWheel(page);
    await wheel.open();
    for (let i = 0; i < 3; i++) await wheel.button("plus").click();
    await expect(wheel.combosLocator).toHaveText(/\+3$/);
    // Once for a retro, however many times somebody clicks.
    expect(await readParams(page, "reaction_used")).toEqual([
      { reaction: "plus" },
    ]);
    commands.push(...(await readCommands(page)));

    const sent = JSON.stringify(commands);
    for (const secret of [teamId, teamName, retroId, "Confidential"]) {
      expect(sent).not.toContain(secret);
    }
    expect(sent).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/);
  });
});
