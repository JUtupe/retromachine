import { randomUUID as uuid } from "node:crypto";
import { expect, type Page, test } from "../playwright/fixtures";
import { HomePage } from "./pages/HomePage";
import { InvitationAcceptPage } from "./pages/InvitationAcceptPage";
import { RetroActivePage } from "./pages/RetroActivePage";
import { RetroCreatePage } from "./pages/RetroCreatePage";
import { TeamCreatePage } from "./pages/team_form/TeamCreatePage";
import { WarmupPage } from "./pages/WarmupPage";

test.use({
  permissions: ["clipboard-write", "clipboard-read"],
});

async function createTeamAndOpenRetroCreate(page: Page) {
  const teamName = `Warmup ${uuid()}`;
  const teamPage = new TeamCreatePage(page);
  await teamPage.goto();
  await teamPage.fillTeamName(teamName);
  await teamPage.saveTeam();
  await expect(page).toHaveURL("/");
  return openRetroCreate(page, teamName);
}

async function openRetroCreate(page: Page, teamName: string) {
  await new HomePage(page).gotoCreateRetro(teamName);
  await expect(page).toHaveURL(/\/retro\/create/);
  return new RetroCreatePage(page);
}

async function inviteSecondUserToTeam(
  firstPage: Page,
  secondPage: Page,
  teamName: string,
) {
  const teamCreate = new TeamCreatePage(firstPage);
  await teamCreate.goto();
  await teamCreate.fillTeamName(teamName);
  await teamCreate.generateInvitationLink();
  const invitationLink = await teamCreate.copyInvitationLink();
  await teamCreate.saveTeam();

  await secondPage.goto(invitationLink);
  await new InvitationAcceptPage(secondPage).acceptInvitation();
  await expect(secondPage).toHaveURL(/\/.*\/board/);
  const notificationStream = secondPage.waitForResponse(
    (response) =>
      response.url().endsWith("/notifications/events") &&
      response.status() === 200,
  );
  await new HomePage(secondPage).goto();
  await notificationStream;
}

async function joinRetroNotification(
  secondPage: Page,
  teamName: string,
  retroId: string,
) {
  await expect(
    secondPage.getByText(`Rozpoczęto retrospektywę zespołu ${teamName}`),
  ).toBeVisible();
  await secondPage.getByRole("button", { name: "Dołącz" }).click();
  await expect(secondPage).toHaveURL(`/retro/${retroId}/warmup`);
}

/** Creates a team and a retro that starts with the TV. */
async function openWarmup(page: Page, gameName?: string) {
  const createRetro = await createTeamAndOpenRetroCreate(page);
  await startRetroWithWarmup(createRetro, gameName);
  return new WarmupPage(page);
}

async function startRetroWithWarmup(
  createRetro: RetroCreatePage,
  gameName?: string,
) {
  if (gameName) await createRetro.chooseWarmup(gameName);
  else await createRetro.chooseRandomWarmup();
  await createRetro.createRetro({ skipWarmup: false });
  await expect(createRetro.page).toHaveURL(/\/retro\/.+\/warmup/);
}

/** Both users in one warmup: the first one leads it, the second one joined. */
async function openWarmupTogether(
  firstPage: Page,
  secondPage: Page,
  gameName?: string,
) {
  const teamName = `Warmup together ${uuid()}`;
  await inviteSecondUserToTeam(firstPage, secondPage, teamName);
  const createRetro = await openRetroCreate(firstPage, teamName);
  await startRetroWithWarmup(createRetro, gameName);
  const retroId = firstPage.url().match(/\/retro\/([^/]+)/)?.[1];
  if (!retroId)
    throw new Error("Created retro URL does not contain a retro ID");
  await joinRetroNotification(secondPage, teamName, retroId);
  return {
    adminWarmup: new WarmupPage(firstPage),
    memberWarmup: new WarmupPage(secondPage),
  };
}

test("skips the warmup by default when creating a retro", async ({
  firstUser,
}) => {
  const createRetro = await createTeamAndOpenRetroCreate(firstUser.page);
  await createRetro.createRetro();

  await expect(firstUser.page).toHaveURL(/\/retro\/.+\/reflection/);
  await expect(new WarmupPage(firstUser.page).tvLocator).toHaveCount(0);
});

test("the TV draws a game and can draw again", async ({ firstUser }) => {
  const warmup = await openWarmup(firstUser.page);
  await warmup.expectStatus("pending");
  await expect(warmup.testCardLocator).toBeVisible();
  await expect(warmup.currentProgramLocator).toHaveCount(0);
  await expect(warmup.startButtonLocator).toBeDisabled();

  await warmup.startDraw();
  await expect(warmup.announcementLocator).toHaveText("Losowanie trwa…");
  await expect(warmup.drawButtonLocator).toBeDisabled();
  await expect(warmup.startButtonLocator).toBeDisabled();
  await expect(warmup.currentProgramLocator).toHaveCount(0);

  await warmup.waitForResult();
  await expect(warmup.currentProgramLocator).toHaveCount(1);
  await expect(warmup.announcementLocator).toContainText("Na ekranie:");
  await expect(warmup.startButtonLocator).toBeEnabled();
  const firstResult = await warmup.announcementLocator.textContent();

  await warmup.startDraw();
  await warmup.waitForResult();
  await expect(warmup.announcementLocator).not.toHaveText(firstResult ?? "");
});

test("a game chosen for the retro is on the screen from the start", async ({
  firstUser,
}) => {
  const warmup = await openWarmup(firstUser.page, "Kokosy");

  await warmup.expectStatus("revealed");
  await expect(warmup.program("coconuts")).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(warmup.tvLocator).toContainText("Ruszaj w lewo i w prawo");
  await expect(warmup.startButtonLocator).toBeEnabled();
});

test("toolbar contains its controls with enlarged browser text", async ({
  firstUser,
}) => {
  const page = firstUser.page;
  await openWarmup(page);
  await page.addStyleTag({ content: "html { font-size: 20px !important; }" });

  const toolbar = page.getByTestId("retro-toolbar");
  await expect(toolbar).toBeVisible();
  const controlsFit = await toolbar.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    return Array.from(element.querySelectorAll("button")).every((button) => {
      const control = button.getBoundingClientRect();
      return (
        control.top >= bounds.top &&
        control.bottom <= bounds.bottom &&
        control.bottom <= window.innerHeight
      );
    });
  });
  expect(controlsFit).toBe(true);
});

test("each person can cross out one game before the draw", async ({
  firstUser,
}) => {
  const warmup = await openWarmup(firstUser.page);

  await warmup.toggleSkip("pump");
  await expect(warmup.program("pump")).toHaveAttribute("data-skipped", "true");
  await warmup.toggleSkip("moles");
  await expect(warmup.program("moles")).toHaveAttribute("data-skipped", "true");
  await expect(warmup.program("pump")).toHaveAttribute("data-skipped", "false");

  await warmup.startDraw();
  await warmup.waitForResult();
  await expect(warmup.currentProgramLocator).toHaveAttribute(
    "data-skipped",
    "false",
  );

  await warmup.toggleSkip("moles");
  await expect(warmup.program("moles")).toHaveAttribute(
    "data-skipped",
    "false",
  );
});

test("a round ends with results and can be played again", async ({
  firstUser,
}) => {
  test.slow();
  const warmup = await openWarmup(firstUser.page, "Skakanka");

  await warmup.startGame();
  await expect(warmup.stageLocator).toBeFocused();
  await expect(warmup.drawButtonLocator).toBeDisabled();

  // Nobody jumps, so the first turn of the rope ends the round.
  await warmup.waitForRoundEnd();
  await expect(warmup.resultsLocator).toHaveText(["1. Ty, 0 skoków"]);

  await warmup.startGame();
  await expect(warmup.resultsLocator).toHaveCount(0);
  await warmup.waitForRoundEnd();
});

test("pumping with the arrow keys bursts the balloon", async ({
  firstUser,
}) => {
  test.slow();
  const warmup = await openWarmup(firstUser.page, "Pompka");
  await warmup.startGame();

  await expect(async () => {
    await warmup.stageLocator.press("ArrowUp");
    await warmup.stageLocator.press("ArrowDown");
    await warmup.expectStatus("finished", 10);
  }).toPass({ intervals: [30], timeout: 60_000 });
  await expect(warmup.resultsLocator).toHaveText(["1. Ty, bum!"]);
});

test("team members follow the draw but cannot control it", async ({
  firstUser,
  secondUser,
}) => {
  test.slow();
  const { adminWarmup, memberWarmup } = await openWarmupTogether(
    firstUser.page,
    secondUser.page,
  );
  await expect(memberWarmup.testCardLocator).toBeVisible();
  await expect(memberWarmup.drawButtonLocator).toHaveCount(0);
  await expect(memberWarmup.startButtonLocator).toHaveCount(0);

  await memberWarmup.toggleSkip("crank");
  await expect(adminWarmup.program("crank")).toHaveAttribute(
    "data-skipped",
    "true",
  );

  await adminWarmup.startDraw();
  await memberWarmup.expectStatus("drawing");
  await Promise.all([
    adminWarmup.waitForResult(),
    memberWarmup.waitForResult(),
  ]);
  await expect(memberWarmup.announcementLocator).toHaveText(
    (await adminWarmup.announcementLocator.textContent()) ?? "",
  );
  await expect(memberWarmup.program("crank")).not.toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(memberWarmup.drawButtonLocator).toHaveCount(0);
  await expect(memberWarmup.startButtonLocator).toHaveCount(0);
});

test("everyone in the retro plays in the same round", async ({
  firstUser,
  secondUser,
}) => {
  test.slow();
  const { adminWarmup, memberWarmup } = await openWarmupTogether(
    firstUser.page,
    secondUser.page,
    "Skakanka",
  );

  await adminWarmup.startGame();
  await memberWarmup.expectStatus("playing");
  await expect(memberWarmup.stageLocator).toBeVisible();

  await Promise.all([
    adminWarmup.waitForRoundEnd(),
    memberWarmup.waitForRoundEnd(),
  ]);
  await expect(adminWarmup.resultsLocator).toHaveCount(2);
  await expect(memberWarmup.resultsLocator).toHaveCount(2);
});

test("the drawn game survives going to reflection and back", async ({
  firstUser,
}) => {
  const warmup = await openWarmup(firstUser.page, "Naleśniki");
  const retro = new RetroActivePage(firstUser.page);

  await retro.nextStage();
  await expect(firstUser.page).toHaveURL(/\/retro\/.+\/reflection/);
  await retro.prevStage();
  await expect(firstUser.page).toHaveURL(/\/retro\/.+\/warmup/);
  await warmup.expectStatus("revealed");
  await expect(warmup.program("pancakes")).toHaveAttribute(
    "aria-current",
    "true",
  );
});
