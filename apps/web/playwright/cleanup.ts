// Removes the accounts that the tests left in the local database, with their
// teams and retros (`npm run test:cleanup`). Do not run it during the tests.
import { connect, TEST_EMAIL_PATTERN } from "./accounts.ts";

const database = await connect();
const teams = await database.query(
  `DELETE FROM "Team" WHERE id IN (
     SELECT team_id FROM "TeamUsers" JOIN "User" ON "User".id = user_id
     WHERE role = 'OWNER' AND email LIKE $1
   )`,
  [TEST_EMAIL_PATTERN],
);
const users = await database.query(`DELETE FROM "User" WHERE email LIKE $1`, [
  TEST_EMAIL_PATTERN,
]);
await database.end();

console.log(
  `Removed ${teams.rowCount} test team(s) and ${users.rowCount} test user(s).`,
);
