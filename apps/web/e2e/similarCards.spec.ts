import { expect, test } from "../playwright/fixtures";
import { joinRetro, startRetro } from "./helpers/retroSetup";
import { GroupPage } from "./pages/GroupPage";
import { ReflectionPage } from "./pages/ReflectionPage";

// Without the model the app compares letters, so the cards share words.
const SIMILAR = ["Długie code review", "Za długie code review"];
const OTHER = "Nowy ekspres do kawy";

test.describe("similar cards", () => {
  test.describe.configure({ timeout: 90_000 });
  let owner: GroupPage;
  let member: GroupPage;

  test.beforeEach(async ({ firstUser, secondUser }) => {
    const { retroId } = await startRetro(firstUser, secondUser);
    await joinRetro(secondUser.page, retroId);
    const reflection = new ReflectionPage(firstUser.page);
    for (const text of [SIMILAR[0], OTHER, SIMILAR[1]]) {
      await reflection.createCard(text);
    }
    await reflection.gotoStage("group");
    await expect(secondUser.page).toHaveURL(/\/group/);
    owner = new GroupPage(firstUser.page);
    member = new GroupPage(secondUser.page);
  });

  test("come together for everyone and anyone can combine them", async () => {
    await expect(member.similarCardsButton).toHaveCount(0);
    await owner.suggestGroups();

    for (const view of [owner, member]) {
      await expect(view.suggestions).toHaveCount(1);
      await expect(view.suggestions.getByTestId("card")).toHaveCount(2);
      await expect(view.suggestions).not.toContainText(OTHER);
      await expect(view.page.getByTestId("group-label")).toHaveCount(0);
    }

    await member.suggestions.getByTestId("suggestion-accept").click();
    for (const view of [owner, member]) {
      await expect(view.suggestions).toHaveCount(0);
      await expect(view.groupContaining(...SIMILAR)).toHaveCount(1);
    }
  });

  test("go back when the suggestion is rejected or taken back", async () => {
    const texts = await owner.cardsLocator.allTextContents();

    await owner.suggestGroups();
    await member.suggestions.getByTestId("suggestion-reject").click();
    await expect(owner.suggestions).toHaveCount(0);

    await owner.suggestGroups();
    await owner.similarCardsButton.click();
    for (const view of [owner, member]) {
      await expect(view.suggestions).toHaveCount(0);
      await expect(view.cardsLocator).toHaveText(texts);
    }
  });

  test("can be dragged in and out of the suggestion", async () => {
    await owner.suggestGroups();

    await owner.addToSuggestion(OTHER);
    for (const view of [owner, member]) {
      await expect(view.suggestions.getByTestId("card")).toHaveCount(3);
    }

    await owner.dropInColumn(OTHER, 0);
    for (const view of [owner, member]) {
      await expect(view.suggestions.getByTestId("card")).toHaveCount(2);
      await expect(view.cardsLocator.last()).toContainText(OTHER);
    }

    // One card is not a group any more.
    await owner.dropInColumn(SIMILAR[0], 0);
    for (const view of [owner, member]) {
      await expect(view.suggestions).toHaveCount(0);
      await expect(view.cardsLocator).toHaveCount(3);
    }
  });
});
