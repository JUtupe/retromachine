import { expect, test } from "../playwright/fixtures";
import {
  createRetro,
  createTeam,
  createTeamWithMember,
  joinRetro,
} from "./helpers/retroSetup";
import { BoardPage } from "./pages/BoardPage";
import { RetroActivePage } from "./pages/RetroActivePage";
import { RetroArchivePage } from "./pages/RetroArchivePage";
import { RetroSummaryPage } from "./pages/RetroSummaryPage";

test.use({ permissions: ["clipboard-write", "clipboard-read"] });

test("archive lists the running retro and then the finished one", async ({
  firstUser,
  secondUser,
}) => {
  const { teamName } = await createTeamWithMember(
    firstUser.page,
    secondUser.page,
  );
  const retroId = await createRetro(firstUser.page, teamName);
  const archive = new RetroArchivePage(firstUser.page);

  await archive.gotoFromHome(teamName);
  await expect(archive.headerLocator).toBeVisible();
  await expect(archive.currentRetroLocator).toHaveCount(1);
  await expect(archive.finishedRetrosLocator).toHaveCount(0);

  await archive.currentRetroLocator.click();
  await expect(firstUser.page).toHaveURL(`/retro/${retroId}/reflection`);

  await new RetroActivePage(firstUser.page).finishRetro();

  await archive.gotoFromHome(teamName);
  await expect(archive.currentRetroLocator).toHaveCount(0);
  await expect(archive.finishedRetrosLocator).toHaveCount(1);
  await expect(archive.finishedRetrosLocator).toHaveText(
    /^Retro \d{2}\.\d{2}\.\d{4} \d{2}:\d{2}/,
  );

  await archive.finishedRetrosLocator.click();
  await expect(firstUser.page).toHaveURL(`/retro/${retroId}/summary`);
});

test("board changes and leaving early do not change a finished retro", async ({
  firstUser,
  secondUser,
}) => {
  const { page } = firstUser;
  const { teamName } = await createTeamWithMember(page, secondUser.page);
  const retroId = await createRetro(page, teamName);
  await joinRetro(secondUser.page, retroId);
  // Was there, wrote nothing and left before the end.
  await secondUser.page.goto("/");

  const retro = new RetroActivePage(page);
  await retro.createCard("Archived card", 1);
  await retro.gotoStage("group");
  await retro.gotoStage("vote");
  await retro.gotoStage("discuss");
  for (const text of ["Deleted later", "Edited later"]) {
    const input = page.getByPlaceholder("Nowy action point...");
    await input.fill(text);
    await input.press("Enter");
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  }
  await retro.finishRetro();

  const summary = new RetroSummaryPage(page);
  await summary.backButtonLocator.click();
  const board = new BoardPage(page);
  await board.waitForLoaded();
  await board.deleteTask("Deleted later");
  await expect(board.card("Deleted later")).toHaveCount(0);
  await board.editTask("Edited later", "Changed on the board");
  // A card is briefly rendered twice while its editing backdrop fades out.
  const changedCard = board.card("Changed on the board");
  await expect(changedCard).toHaveCount(1);
  await board.setOwner("Changed on the board", "E2E Second");
  await expect(
    changedCard.getByTestId("card-author").filter({ hasText: "E2E Second" }),
  ).toHaveCount(1);

  await page.goto(`/retro/${retroId}/summary`);
  await expect(summary.peopleLocator).toHaveText([/E2E First/, /E2E Second/]);
  await expect(summary.columnsLocator.nth(1)).toContainText("Archived card");
  await expect(summary.actionPoint("Deleted later")).toContainText("E2E First");
  await expect(summary.actionPoint("Edited later")).toContainText("E2E First");
  await expect(page.getByText("Changed on the board")).toHaveCount(0);
});

test("member can open the archive", async ({ firstUser, secondUser }) => {
  const { teamName } = await createTeamWithMember(
    firstUser.page,
    secondUser.page,
  );
  const retroId = await createRetro(firstUser.page, teamName);
  await joinRetro(secondUser.page, retroId);

  const archive = new RetroArchivePage(secondUser.page);
  await archive.gotoFromHome(teamName);
  await expect(archive.headerLocator).toBeVisible();
  await expect(archive.currentRetroLocator).toHaveCount(1);
});

test("non-member is redirected away from the archive", async ({
  firstUser,
  secondUser,
}) => {
  const { teamName } = await createTeam(firstUser.page);
  await new RetroArchivePage(firstUser.page).gotoFromHome(teamName);
  await expect(firstUser.page.getByTestId("archive-header")).toBeVisible();
  const archiveUrl = firstUser.page.url();

  await secondUser.page.goto(archiveUrl);
  await expect(secondUser.page).toHaveURL(/\/$/);
  await expect(secondUser.page.getByTestId("archive-header")).toHaveCount(0);
});
