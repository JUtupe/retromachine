import { expect, test } from "../playwright/fixtures";
import { recordDragPreviews } from "./helpers/recordDragPreviews";
import { joinRetro, startRetro } from "./helpers/retroSetup";
import { GroupPage } from "./pages/GroupPage";
import { ReflectionPage } from "./pages/ReflectionPage";

test.describe("group", () => {
  test.describe.configure({ timeout: 90_000 });
  let owner: GroupPage;
  let member: GroupPage;

  test.beforeEach(async ({ firstUser, secondUser }) => {
    const { retroId } = await startRetro(firstUser, secondUser);
    await joinRetro(secondUser.page, retroId);

    const ownerReflection = new ReflectionPage(firstUser.page);
    const memberReflection = new ReflectionPage(secondUser.page);
    await ownerReflection.createCard("Owner card");
    await ownerReflection.createCard("Owner second");
    await memberReflection.createCard("Member card");
    await expect(ownerReflection.teamCounter(0)).toHaveText(/^3 kartki/);

    await ownerReflection.gotoStage("group");
    await expect(secondUser.page).toHaveURL(/\/group/);
    owner = new GroupPage(firstUser.page);
    member = new GroupPage(secondUser.page);
  });

  test("everyone sees all cards in the group phase", async () => {
    for (const view of [owner, member]) {
      await expect(view.cardsLocator).toHaveCount(3);
      await expect(view.card("Owner card")).toBeVisible();
      await expect(view.card("Owner second")).toBeVisible();
      await expect(view.card("Member card")).toBeVisible();
    }
  });

  test("merges cards into a group synced to other users", async () => {
    await owner.mergeCard("Member card", "Owner card");

    for (const view of [owner, member]) {
      await expect(
        view.groupContaining("Owner card", "Member card"),
      ).toHaveCount(1);
      await expect(view.groupContaining("Owner second")).toHaveCount(1);
    }
  });

  test("ungroups a child card by dropping it on an empty area", async () => {
    await owner.mergeCard("Member card", "Owner card");
    await expect(
      owner.groupContaining("Owner card", "Member card"),
    ).toHaveCount(1);

    await owner.dropInColumn("Member card", 0);
    for (const view of [owner, member]) {
      await expect(
        view.groupContaining("Owner card", "Member card"),
      ).toHaveCount(0);
      await expect(view.cardsLocator).toHaveCount(3);
    }
  });

  test("shows what moves while a card is dragged", async ({ firstUser }) => {
    const previews = await recordDragPreviews(firstUser.page);
    await owner.mergeCard("Member card", "Owner card");
    await expect(
      owner.groupContaining("Owner card", "Member card"),
    ).toHaveCount(1);
    // The first card of a group takes the whole group with it.
    await owner.dropInColumn("Owner card", 1);
    await expect(owner.cardsInColumn(1)).toHaveCount(2);
    // Any other card leaves the group alone.
    await owner.dropInColumn("Member card", 0);
    await expect(owner.cardsInColumn(1)).toHaveCount(1);

    await expect.poll(() => previews().length).toBe(3);
    const [single, group, child] = previews();
    expect(single.text).toContain("Member card");
    expect(single.text).not.toContain("2 karty");
    expect(group.text).toContain("Owner card");
    expect(group.text).toContain("2 karty");
    expect(child.text).toContain("Member card");
    expect(child.text).not.toContain("2 karty");
    // Windows fades previews above this size.
    for (const { width, height } of previews()) {
      expect(width).toBeGreaterThan(0);
      expect(width).toBeLessThanOrEqual(280);
      expect(height).toBeGreaterThan(0);
      expect(height).toBeLessThanOrEqual(280);
    }
  });

  test("keeps the order given by dragging, also for others and in the vote", async ({
    firstUser,
    secondUser,
  }) => {
    // The newest card is at the top.
    const before = ["Member card", "Owner second", "Owner card"];
    await expect(owner.cardsInColumn(0)).toContainText(before);

    await owner.moveCardAbove("Owner card", "Owner second");
    const expected = ["Member card", "Owner card", "Owner second"];
    // Others see for a moment who did it.
    await expect(member.movedByMarks).toHaveCount(1);
    await expect(owner.movedByMarks).toHaveCount(0);
    for (const view of [owner, member]) {
      await expect(view.cardsInColumn(0)).toContainText(expected);
    }
    await expect(member.movedByMarks).toHaveCount(0);

    await firstUser.page.reload();
    await expect(owner.cardsInColumn(0)).toContainText(expected);
    await owner.gotoStage("vote");
    await expect(secondUser.page).toHaveURL(/\/vote/);
    await expect(member.cardsInColumn(0)).toContainText(expected);
  });

  test("leaves a card where it was dropped", async ({ firstUser }) => {
    const card = owner.card("Owner card");
    const from = await card.boundingBox();
    const afterDrop = firstUser.page.evaluate(
      () =>
        new Promise<number | undefined>((resolve) => {
          const getLeft = () =>
            Array.from(document.querySelectorAll('[data-testid="card"]'))
              .find((element) => element.textContent?.includes("Owner card"))
              ?.getBoundingClientRect().left;
          window.addEventListener("drop", () =>
            window.setTimeout(() => resolve(getLeft()), 100),
          );
        }),
    );
    await owner.dropInColumn("Owner card", 1);
    // Not on its way from the old column.
    const left = await afterDrop;
    await expect(
      owner.cardsInColumn(1).filter({ hasText: "Owner card" }),
    ).toHaveCount(1);
    await expect
      .poll(async () => (await card.boundingBox())?.x)
      .toBeCloseTo(left ?? 0, 0);
    expect(left).toBeGreaterThan(from?.x ?? 0);
  });

  test("keeps one connection through the stages", async ({
    firstUser,
    secondUser,
  }) => {
    // Without one a person is gone for a moment: left out of a warmup game,
    // not counted, and what they do is lost.
    const opened: string[] = [];
    for (const { page } of [firstUser, secondUser]) {
      page.on("websocket", (socket) => {
        if (socket.url().includes("retro_id=")) opened.push(page.url());
      });
    }
    for (const stage of ["vote", "discuss"] as const) {
      await owner.gotoStage(stage);
      await expect(secondUser.page).toHaveURL(new RegExp(`/${stage}$`));
    }
    // The command goes through the connection from before the stages.
    await owner.readyButtonLocator.click();
    await expect(member.readyProgressLocator).toHaveAttribute(
      "aria-valuenow",
      "50",
    );
    expect(opened).toEqual([]);
  });

  test("moves a whole group to another column", async () => {
    await owner.mergeCard("Member card", "Owner card");
    await expect(
      owner.groupContaining("Owner card", "Member card"),
    ).toHaveCount(1);

    await owner.dropInColumn("Owner card", 1);
    for (const view of [owner, member]) {
      await expect(view.cardsInColumn(1)).toHaveCount(2);
      await expect(view.cardsInColumn(0)).toHaveCount(1);
      await expect(
        view.cardsInColumn(1).filter({ hasText: "Owner card" }),
      ).toHaveCount(1);
      await expect(
        view.cardsInColumn(1).filter({ hasText: "Member card" }),
      ).toHaveCount(1);
    }
  });
});
