import { randomUUID as uuid } from "node:crypto";
import { expect, test } from "../playwright/fixtures";
import { createTeam } from "./helpers/retroSetup";
import { BoardPage } from "./pages/BoardPage";
import { HomePage } from "./pages/HomePage";

test("empty task is cancelled instead of saved", async ({ firstUser }) => {
  const { teamName } = await createTeam(firstUser);
  await new HomePage(firstUser.page).gotoTaskList(teamName);
  const board = new BoardPage(firstUser.page);
  await board.waitForLoaded();

  await board.column(0).getByTestId("board-add-task").click();
  const input = firstUser.page.getByTestId("editable-text-input");
  await expect(input).toBeFocused();
  await input.fill("   ");
  await input.press("Enter");

  await expect(board.cards).toHaveCount(0);
});

test("can create, edit and delete a task", async ({ firstUser }) => {
  const { teamName } = await createTeam(firstUser);
  await new HomePage(firstUser.page).gotoTaskList(teamName);
  const board = new BoardPage(firstUser.page);
  await board.waitForLoaded();
  const text = uuid();
  const edited = uuid();

  await board.addTask(0, text);
  await expect(board.column(0).getByText(text)).toBeVisible();

  await firstUser.page.reload();
  await expect(board.card(text)).toBeVisible();

  await board.editTask(text, edited);
  await expect(board.card(edited)).toBeVisible();

  await firstUser.page.reload();
  await expect(board.card(edited)).toBeVisible();
  await expect(board.card(text)).toHaveCount(0);

  await board.deleteTask(edited);
  await expect(board.cards).toHaveCount(0);

  await firstUser.page.reload();
  await board.waitForLoaded();
  await expect(board.cards).toHaveCount(0);
});

test("an edited task keeps its place after reload", async ({
  firstUser,
  secondUser,
}) => {
  const { teamName } = await createTeam(firstUser, secondUser);
  await new HomePage(firstUser.page).gotoTaskList(teamName);
  const board = new BoardPage(firstUser.page);
  await board.waitForLoaded();
  const [first, second, third, edited] = Array.from({ length: 4 }, uuid);
  for (const text of [first, second, third]) {
    await board.addTask(0, text);
    await expect(board.card(text)).toBeVisible();
  }

  await board.editTask(first, edited);
  await expect(board.card(edited)).toHaveCount(1);
  await board.setOwner(edited, "E2E Second");
  await expect(
    board.card(edited).getByTestId("card-author").last(),
  ).toContainText("E2E Second");

  await firstUser.page.reload();
  await expect(board.cards).toContainText([edited, second, third]);
});

test("can change the owner of a task and unassign it", async ({
  firstUser,
  secondUser,
}) => {
  const { teamName } = await createTeam(firstUser, secondUser);
  await new HomePage(firstUser.page).gotoTaskList(teamName);
  const board = new BoardPage(firstUser.page);
  await board.waitForLoaded();
  const text = uuid();
  await board.addTask(0, text);

  // a card is briefly rendered twice while it animates after an update
  const author = board.card(text).getByTestId("card-author").last();
  await expect(author).toContainText("E2E First");

  await board.setOwner(text, "E2E Second");
  await expect(author).toContainText("E2E Second");

  await firstUser.page.reload();
  await expect(author).toContainText("E2E Second");

  await board.setOwner(text, "Nieprzypisany");
  await expect(author).toContainText("Nieprzypisany");

  await firstUser.page.reload();
  await expect(author).toContainText("Nieprzypisany");
});

test("dragged task stays in the new column after reload", async ({
  firstUser,
}) => {
  const { teamName } = await createTeam(firstUser);
  await new HomePage(firstUser.page).gotoTaskList(teamName);
  const board = new BoardPage(firstUser.page);
  await board.waitForLoaded();
  const text = uuid();
  await board.addTask(0, text);
  await expect(board.column(0).getByText(text)).toBeVisible();

  await board.moveTask(text, 1);

  await firstUser.page.reload();
  await expect(board.column(1).getByText(text)).toBeVisible();
  await expect(board.column(0).getByText(text)).toHaveCount(0);
});

test("tasks keep the order given by dragging, also for another user", async ({
  firstUser,
  secondUser,
}) => {
  const { teamId, teamName } = await createTeam(firstUser, secondUser);
  await new HomePage(firstUser.page).gotoTaskList(teamName);
  const board = new BoardPage(firstUser.page);
  await board.waitForLoaded();
  const otherBoard = new BoardPage(secondUser.page);
  await otherBoard.goto(teamId);
  const [first, second, third, other] = Array.from({ length: 4 }, uuid);
  for (const text of [first, second, third]) {
    await board.addTask(0, text);
    await expect(board.card(text)).toBeVisible();
  }
  await board.addTask(1, other);
  await expect(otherBoard.cards).toHaveCount(4);
  const cardsIn = (page: BoardPage, column: number) =>
    page.column(column).getByTestId("card");

  await board.moveTaskAbove(third, second);
  // Others see for a moment who did it.
  await expect(otherBoard.movedByMarks).toHaveCount(1);
  await expect(board.movedByMarks).toHaveCount(0);
  await expect(cardsIn(board, 0)).toContainText([first, third, second]);
  await expect(cardsIn(otherBoard, 0)).toContainText([first, third, second]);

  await board.moveTaskAbove(other, first);
  await expect(cardsIn(board, 1)).toHaveCount(0);
  const expected = [other, first, third, second];
  await expect(cardsIn(board, 0)).toContainText(expected);
  await expect(cardsIn(otherBoard, 0)).toContainText(expected);

  await firstUser.page.reload();
  await expect(cardsIn(board, 0)).toContainText(expected);
});

test("task changes appear in realtime for another user", async ({
  firstUser,
  secondUser,
}) => {
  const { teamId, teamName } = await createTeam(firstUser, secondUser);
  await new HomePage(firstUser.page).gotoTaskList(teamName);
  const board = new BoardPage(firstUser.page);
  await board.waitForLoaded();
  const otherBoard = new BoardPage(secondUser.page);
  await otherBoard.goto(teamId);

  const text = uuid();
  const edited = uuid();

  await board.addTask(0, text);
  await expect(otherBoard.column(0).getByText(text)).toBeVisible();

  await board.editTask(text, edited);
  await expect(otherBoard.card(edited)).toBeVisible();
  await expect(otherBoard.card(text)).toHaveCount(0);

  await board.moveTask(edited, 1);
  await expect(otherBoard.column(1).getByText(edited)).toBeVisible();

  await board.deleteTask(edited);
  await expect(otherBoard.cards).toHaveCount(0);
});

test("only-mine switch dims tasks of other users", async ({
  firstUser,
  secondUser,
}) => {
  const { teamId, teamName } = await createTeam(firstUser, secondUser);
  await new HomePage(firstUser.page).gotoTaskList(teamName);
  const board = new BoardPage(firstUser.page);
  await board.waitForLoaded();
  const otherBoard = new BoardPage(secondUser.page);
  await otherBoard.goto(teamId);

  const mine = uuid();
  const theirs = uuid();
  await board.addTask(0, mine);
  await otherBoard.addTask(0, theirs);
  await expect(board.card(theirs)).toBeVisible();

  const dimmed = (text: string) =>
    board.column(0).locator(".opacity-30").filter({ hasText: text });

  await expect(dimmed(theirs)).toHaveCount(0);
  await board.onlyMineSwitch.click();

  await expect(dimmed(theirs)).toHaveCount(1);
  await expect(dimmed(mine)).toHaveCount(0);
  // other tasks are dimmed, not hidden
  await expect(board.card(theirs)).toBeVisible();
  // own tasks are moved to the top
  await expect(board.column(0).getByTestId("card").first()).toContainText(mine);

  await board.onlyMineSwitch.click();
  await expect(dimmed(theirs)).toHaveCount(0);
});

test("only the owner sees the board edit button", async ({
  firstUser,
  secondUser,
}) => {
  const { teamId, teamName } = await createTeam(firstUser, secondUser);
  await new HomePage(firstUser.page).gotoTaskList(teamName);
  const board = new BoardPage(firstUser.page);
  await board.waitForLoaded();
  const otherBoard = new BoardPage(secondUser.page);

  await expect(board.editBoardButton).toBeVisible();
  await otherBoard.goto(teamId);
  await expect(otherBoard.editBoardButton).toHaveCount(0);

  await board.editBoardButton.click();
  await expect(firstUser.page).toHaveURL(/\/team\/.+\/board\/edit/);
});
