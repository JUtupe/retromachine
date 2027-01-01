// Removes the accounts that the tests left in the local database, with their
// teams, retros and organizations (`npm run test:cleanup`). Do not run it during the tests.
import { connect, TEST_EMAIL_PATTERN } from "./accounts.ts";

const database = await connect();
const teams = await database.query(
  `DELETE FROM "Team" WHERE id IN (
     SELECT team_id FROM "TeamUsers" JOIN "User" ON "User".id = user_id
     WHERE role = 'OWNER' AND email LIKE $1
   )`,
  [TEST_EMAIL_PATTERN],
);
const organizations = await database.query<{ organization_id: string }>(
  `SELECT DISTINCT organization_id FROM "User"
   WHERE email LIKE $1 AND organization_id IS NOT NULL`,
  [TEST_EMAIL_PATTERN],
);
const users = await database.query(`DELETE FROM "User" WHERE email LIKE $1`, [
  TEST_EMAIL_PATTERN,
]);
// The ones left without people and teams, so never one that is used by hand.
const removedOrganizations = await database.query(
  `DELETE FROM "Organization" WHERE id = ANY($1)
     AND NOT EXISTS (SELECT 1 FROM "User" WHERE organization_id = "Organization".id)
     AND NOT EXISTS (SELECT 1 FROM "Team" WHERE organization_id = "Organization".id)`,
  [organizations.rows.map((row) => row.organization_id)],
);
await database.end();

console.log(
  `Removed ${teams.rowCount} test team(s), ${users.rowCount} test user(s) and ${removedOrganizations.rowCount} test organization(s).`,
);
