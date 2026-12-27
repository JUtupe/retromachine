import { expect, test } from "../playwright/fixtures";
import { SettingsModal } from "./pages/SettingsModal";

test.describe("English browser", () => {
  test.use({ locale: "en-US" });

  test("sees the landing page in English", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: /Online retrospectives/ }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page).toHaveTitle(/Online retrospectives/);
  });
});

test("language can be changed in the settings", async ({ firstUser }) => {
  const { page } = firstUser;
  const html = page.locator("html");
  await page.goto("/");
  await expect(html).toHaveAttribute("lang", "pl");

  const settings = new SettingsModal(page);
  await settings.open();
  await settings.dialogLocator.getByRole("combobox", { name: "Język" }).click();
  await page.getByRole("option", { name: "English" }).click();

  const englishDialog = page.getByRole("dialog", { name: "Settings" });
  await expect(englishDialog).toBeVisible();
  await expect(html).toHaveAttribute("lang", "en");

  // The choice is stronger than the Polish browser, also after a reload.
  await page.reload();
  await expect(html).toHaveAttribute("lang", "en");

  await settings.userMenuLocator.click();
  await page.getByText("Settings", { exact: true }).click();
  await englishDialog.getByRole("combobox", { name: "Language" }).click();
  await page.getByRole("option", { name: "Browser language" }).click();

  await expect(settings.dialogLocator).toBeVisible();
  await expect(html).toHaveAttribute("lang", "pl");
});
