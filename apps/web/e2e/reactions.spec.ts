import { expect, test } from "../playwright/fixtures";
import { joinRetro, startRetro } from "./helpers/retroSetup";
import { GroupPage } from "./pages/GroupPage";
import { ReactionWheel } from "./pages/ReactionWheel";
import { SettingsModal } from "./pages/SettingsModal";

test.describe("reactions", () => {
  test.describe.configure({ timeout: 90_000 });
  let ownerRetro: GroupPage;
  let owner: ReactionWheel;
  let member: ReactionWheel;

  test.beforeEach(async ({ firstUser, secondUser }) => {
    const { retroId } = await startRetro(firstUser, secondUser);
    await joinRetro(secondUser.page, retroId);

    ownerRetro = new GroupPage(firstUser.page);
    owner = new ReactionWheel(firstUser.page);
    member = new ReactionWheel(secondUser.page);
    await ownerRetro.createCard("Long meetings");
    await expect(owner.toggleLocator).toBeHidden();

    await ownerRetro.gotoStage("group");
    await expect(secondUser.page).toHaveURL(/\/group/);
  });

  test("reaction buttons stay centered in their holes with larger text", async () => {
    await owner.page.addStyleTag({ content: "html { font-size: 20px }" });
    await owner.open();
    await owner.expectButtonsCentered();
  });

  test("a tomato hits a card and a person on the screens of the team", async () => {
    await owner.open();
    await owner.dropOn("tomato", ownerRetro.card("Long meetings"));
    await owner.expectPainted("reaction-stains");
    await member.expectPainted("reaction-stains");

    // The first avatar is of the other person; the last one is mine.
    await member.expectPainted("reaction-effects", false);
    await owner.dropOn("tomato", owner.avatarsLocator.first());
    await member.expectPainted("reaction-effects");
  });

  test("+1 of one person adds up for everyone and then disappears", async () => {
    await member.open();
    for (let i = 0; i < 6; i++) await member.button("plus").click();

    for (const view of [owner, member]) {
      await expect(view.combosLocator).toHaveText(/\+6$/);
    }
    for (const view of [owner, member]) {
      await expect(view.combosLocator).toHaveCount(0);
    }
  });

  test("the team gets an ovation when everybody claps", async () => {
    await owner.open();
    await member.open();

    await owner.hold("clap");
    await expect(member.applauseMeterLocator).toHaveAttribute(
      "data-shown",
      "true",
    );
    await expect(member.applauseMeterLocator).not.toContainText("Owacja");

    await member.hold("clap");
    for (const view of [owner, member]) {
      await expect(view.applauseMeterLocator).toContainText(
        "Owacja na stojąco!",
      );
    }

    await owner.release();
    await member.release();
    for (const view of [owner, member]) {
      await expect(view.applauseMeterLocator).toHaveAttribute(
        "data-shown",
        "false",
      );
    }
  });

  test("the key aims at the card under the pointer", async () => {
    const card = ownerRetro.card("Long meetings");
    await owner.aimAt(card);
    await expect(card).toHaveAttribute("data-reaction-aimed");
    await owner.button("tomato").click();
    await member.expectPainted("reaction-stains");

    await owner.page.keyboard.press("Escape");
    await expect(owner.wheelLocator).toBeHidden();
    await expect(card).not.toHaveAttribute("data-reaction-aimed");
  });

  test("everyone sees a flood when the whole team throws tomatoes", async () => {
    await owner.open();
    await member.open();

    await owner.button("tomato").click();
    await member.expectPainted("reaction-stains");
    await member.expectFlooded(false);

    await member.button("tomato").click();
    await Promise.all([owner.expectFlooded(), member.expectFlooded()]);
    await Promise.all([
      owner.expectFlooded(false),
      member.expectFlooded(false),
    ]);
  });

  test("one click is enough for the reactions with a gesture", async () => {
    await owner.open();
    await owner.button("record").click();
    for (const view of [owner, member]) {
      await expect(view.stuckRecordLocator).toBeVisible();
    }
    await expect(member.stuckRecordLocator).toBeHidden();

    await owner.button("rose").click();
    await member.expectPainted("reaction-stains");
    await member.expectPainted("reaction-effects", false);
    await owner.button("confetti").click();
    await member.expectPainted("reaction-effects");
  });

  test("reactions can be turned off and are only in the stages of talking", async ({
    secondUser,
  }) => {
    const settings = new SettingsModal(secondUser.page);
    await settings.open();
    await settings.setShowReactions(false);
    await settings.close();
    await expect(member.toggleLocator).toBeHidden();

    await owner.open();
    await owner.button("plus").click();
    await expect(owner.combosLocator).toHaveCount(1);
    await expect(member.combosLocator).toHaveCount(0);

    await ownerRetro.gotoStage("vote");
    await expect(owner.toggleLocator).toBeHidden();
    await expect(owner.wheelLocator).toBeHidden();
    await ownerRetro.gotoStage("discuss");
    await expect(owner.toggleLocator).toBeVisible();
  });
});
