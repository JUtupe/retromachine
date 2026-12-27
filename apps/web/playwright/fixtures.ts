import { type Browser, test as base, type Page } from "@playwright/test";
import type { Client } from "pg";
import { connect, createAccount } from "./accounts";

export type TestUser = {
  page: Page;
  email: string;
  /** Access token for calling the API directly. */
  token: string;
};

/**
 * Every test gets users of its own. Shared ones would collect the teams of all
 * tests, and the home page asks the API about each of them.
 */
const signedInUser =
  (nick: string) =>
  async (
    { browser, database }: { browser: Browser; database: Client },
    use: (user: TestUser) => Promise<void>,
  ) => {
    const { email, token, storageState } = await createAccount(database, nick);
    const context = await browser.newContext({ storageState });
    await use({ page: await context.newPage(), email, token });
    await context.close();
  };

export * from "@playwright/test";
export const test = base.extend<
  { firstUser: TestUser; secondUser: TestUser },
  { database: Client }
>({
  database: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright requires a destructured argument.
    async ({}, use) => {
      const database = await connect();
      await use(database);
      await database.end();
    },
    { scope: "worker" },
  ],
  firstUser: signedInUser("E2E First"),
  secondUser: signedInUser("E2E Second"),
});
