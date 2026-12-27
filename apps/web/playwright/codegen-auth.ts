// Signs in two users for `npm run test:codegen` and `test:codegen2`.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { connect, createAccount } from "./accounts.ts";

const directory = path.join(import.meta.dirname, ".auth");
await mkdir(directory, { recursive: true });

const database = await connect();
for (const [file, nick] of [
  ["first-user.json", "E2E First"],
  ["second-user.json", "E2E Second"],
]) {
  const { storageState } = await createAccount(database, nick);
  await writeFile(path.join(directory, file), JSON.stringify(storageState));
}
await database.end();
