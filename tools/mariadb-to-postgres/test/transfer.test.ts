import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { after, afterEach, before, beforeEach, test } from "node:test";
import { type Connection, createConnection } from "mariadb";
import pg from "pg";
import { Source, Target } from "../src/databases.ts";
import { check, transfer, verify } from "../src/transfer.ts";

/**
 * Needs both servers and an account that may create databases, see README.md.
 * Each test works on databases of its own and removes them.
 */
const requireUrl = (name: string): string => {
  const url = process.env[name];
  if (!url) throw new Error(`${name} is not set, see README.md`);
  return url;
};
const sourceServer = requireUrl("TEST_SOURCE_SERVER_URL");
const targetServer = requireUrl("TEST_TARGET_SERVER_URL");

const read = (...path: string[]) =>
  readFileSync(join(import.meta.dirname, ...path), "utf8");
const SOURCE_SCHEMA = read("source-schema.sql");
const MIGRATIONS = join(
  "..",
  "..",
  "..",
  "apps",
  "api",
  "prisma",
  "migrations",
);
const TARGET_SCHEMA = readdirSync(join(import.meta.dirname, MIGRATIONS), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => read(MIGRATIONS, name, "migration.sql"))
  .join("\n");

const withDatabase = (server: string, database: string) =>
  Object.assign(new URL(server), { pathname: `/${database}` }).href;

let sourceAdmin: Connection;
let targetAdmin: pg.Client;
let database: string;
let mariadb: Connection;
let postgres: pg.Client;
const opened: { close(): Promise<void> }[] = [];

const connectSource = (name?: string) => {
  const { hostname, port, username, password } = new URL(sourceServer);
  return createConnection({
    host: hostname,
    port: Number(port),
    user: username,
    password,
    database: name,
    multipleStatements: true,
    charset: "utf8mb4",
  });
};

const open = async () => {
  const source = await Source.open(withDatabase(sourceServer, database));
  opened.push(source);
  const target = await Target.open(withDatabase(targetServer, database));
  opened.push(target);
  return { source, target };
};
const close = async () => {
  for (const connection of opened.splice(0)) await connection.close();
};

const insert = (table: string, row: Record<string, unknown>) =>
  mariadb.query(
    `INSERT INTO \`${table}\` (${Object.keys(row)
      .map((name) => `\`${name}\``)
      .join(", ")}) VALUES (${Object.keys(row).fill("?").join(", ")})`,
    Object.values(row),
  );
const insertUser = (id: string, email: string) =>
  insert("User", { id, nick: id, email, avatar_link: "", google_id: id });

before(async () => {
  sourceAdmin = await connectSource();
  targetAdmin = new pg.Client({ connectionString: targetServer });
  await targetAdmin.connect();
});
after(async () => {
  await sourceAdmin.end();
  await targetAdmin.end();
});
beforeEach(async () => {
  database = `transfer_test_${randomUUID().replaceAll("-", "")}`;
  await sourceAdmin.query(
    `CREATE DATABASE ${database} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await targetAdmin.query(`CREATE DATABASE ${database}`);
  mariadb = await connectSource(database);
  await mariadb.query(`SET foreign_key_checks = 0; ${SOURCE_SCHEMA}`);
  await mariadb.query("SET foreign_key_checks = 1");
  postgres = new pg.Client({
    connectionString: withDatabase(targetServer, database),
  });
  await postgres.connect();
  await postgres.query(TARGET_SCHEMA);
});
afterEach(async () => {
  await close();
  await mariadb.end();
  await postgres.end();
  await sourceAdmin.query(`DROP DATABASE ${database}`);
  await targetAdmin.query(`DROP DATABASE ${database}`);
});

const rowsOf = async (query: string) => (await postgres.query(query)).rows;

test("transfers every table and keeps the values", async () => {
  const roomState = {
    version: 1,
    cards: [
      { id: "c", text: 'Zażółć "gęślą" \\ 😀\n\t\u2028', authorId: "u1" },
    ],
    timerEnds: 1793000000123,
    ratio: 0.1,
    votes: [],
    warmup: null,
  };
  await insertUser("u1", "jan@firma.test");
  await insert("Team", { id: "t1", name: "Zespół 😀", invite_key: null });
  await insert("Team", { id: "t2", name: "", invite_key: "Key" });
  await insert("TeamUsers", { team_id: "t1", user_id: "u1", role: "OWNER" });
  await insert("TeamUsers", { team_id: "t2", user_id: "u1", role: "ADMIN" });
  await insert("Board", { team_id: "t1", default_column_id: "b1" });
  await insert("BoardColumn", { id: "b1", team_id: "t1", order: 3, name: "x" });
  await insert("Retrospective", {
    id: "r1",
    team_id: "t1",
    // This hour does not exist in Poland; a Date in local time would move it.
    date: "2026-03-29 02:30:00.007",
    is_running: 1,
    room_state: JSON.stringify(roomState),
  });
  await insert("Retrospective", {
    id: "r2",
    team_id: "t1",
    date: "2026-10-25 02:30:00.000",
    is_running: 0,
    room_state: null,
  });
  await insert("Task", {
    id: "k1",
    description: "a".repeat(20_000),
    owner_id: null,
    retro_id: "r1",
    team_id: "t1",
    column_id: "b1",
  });
  await insert("ReflectionCard", {
    id: "f1",
    user_id: "u1",
    team_id: "t1",
    text: "'; DROP TABLE x; --",
  });
  await insert("Invite", {
    id: "i1",
    email: "a@b.test",
    team_id: "t1",
    from: "u1",
  });
  await insert("PokerDeck", {
    id: "p1",
    team_id: "t1",
    name: "d",
    cards: '["1","☕"]',
  });
  await insert("WarmupLink", { id: "w1", team_id: "t1", name: "n", url: "u" });
  await insert("AuthSession", {
    id: "s1",
    user_id: "u1",
    expires_at: "2026-12-31 23:59:59.999",
    revoked_at: null,
  });
  await insert("AuthRefreshToken", { hash: "h1", session_id: "s1" });
  await insert("OAuthState", {
    hash: "h2",
    binding_hash: "h3",
    expires_at: "2026-01-01 00:00:00.000",
  });

  const { source, target } = await open();
  const reports = await transfer(source, target);

  assert.deepEqual(
    reports.map(({ source, target, adjusted }) => [source, target, adjusted]),
    [
      [1, 1, 0], // User
      [2, 2, 0], // Team
      [2, 2, 0], // TeamUsers
      [1, 1, 0], // Board
      [1, 1, 0], // BoardColumn
      [2, 2, 0], // Retrospective
      ...Array(8).fill([1, 1, 0]),
    ],
  );
  assert.deepEqual(
    await rowsOf(
      `SELECT id, date::text, is_running, room_state FROM "Retrospective" ORDER BY id`,
    ),
    [
      {
        id: "r1",
        date: "2026-03-29 02:30:00.007",
        is_running: true,
        room_state: roomState,
      },
      {
        id: "r2",
        date: "2026-10-25 02:30:00",
        is_running: false,
        room_state: null,
      },
    ],
  );
  assert.deepEqual(
    await rowsOf(`SELECT name, invite_key FROM "Team" ORDER BY id`),
    [
      { name: "Zespół 😀", invite_key: null },
      { name: "", invite_key: "Key" },
    ],
  );
  assert.deepEqual(await rowsOf(`SELECT cards FROM "PokerDeck"`), [
    { cards: ["1", "☕"] },
  ]);
});

test("adjusts what PostgreSQL would refuse and reports it", async () => {
  await insertUser("u1", " Jan.Nowak@Firma.test ");
  await insertUser("u2", "ola@firma.test");
  await insert("Team", { id: "t1", name: "NUL \u0000 here" });
  await insert("Retrospective", {
    id: "r1",
    team_id: "t1",
    date: "2026-01-01 00:00:00.000",
    is_running: 0,
    room_state: '{"text":"NUL \\u0000 and \\ud83d\\ude00"}',
  });

  const { source, target } = await open();
  const reports = await transfer(source, target);

  assert.deepEqual(
    reports.filter(({ adjusted }) => adjusted > 0),
    [
      { table: "User", source: 2, target: 2, adjusted: 1 },
      { table: "Team", source: 1, target: 1, adjusted: 1 },
      { table: "Retrospective", source: 1, target: 1, adjusted: 1 },
    ],
  );
  assert.deepEqual(await rowsOf(`SELECT email FROM "User" ORDER BY id`), [
    { email: "jan.nowak@firma.test" },
    { email: "ola@firma.test" },
  ]);
  assert.deepEqual(await rowsOf(`SELECT name FROM "Team"`), [
    { name: "NUL  here" },
  ]);
  assert.deepEqual(await rowsOf(`SELECT room_state FROM "Retrospective"`), [
    { room_state: { text: "NUL  and 😀" } },
  ]);
});

test("stops when two e-mails become the same and names the rows", async () => {
  // Without the case-insensitive collation such rows could be saved.
  await mariadb.query(
    "ALTER TABLE `User` MODIFY `email` VARCHAR(191) COLLATE utf8mb4_bin NOT NULL",
  );
  await insertUser("u1", "jan@firma.test");
  await insertUser("u2", "Jan@firma.test");

  const { source, target } = await open();

  await assert.rejects(transfer(source, target), {
    problems: ["User rows u1, u2 share an e-mail"],
  });
  await close();
  assert.deepEqual(await rowsOf(`SELECT id FROM "User"`), []);
});

test("does not touch a database that already holds data", async () => {
  await insertUser("u1", "jan@firma.test");
  await postgres.query(
    `INSERT INTO "Team" (id, name) VALUES ('new', 'made after the switch')`,
  );

  const { source, target } = await open();

  await assert.rejects(transfer(source, target), {
    problems: ["table Team has rows"],
  });
  await close();
  assert.deepEqual(await rowsOf(`SELECT id FROM "User"`), []);
});

test("leaves PostgreSQL empty when a row cannot be written", async () => {
  await insertUser("u1", "jan@firma.test");
  await mariadb.query("SET foreign_key_checks = 0");
  await insert("TeamUsers", { team_id: "gone", user_id: "u1" });

  const { source, target } = await open();

  await assert.rejects(transfer(source, target), /TeamUsers_team_id_fkey/);
  await close();
  assert.deepEqual(await rowsOf(`SELECT id FROM "User"`), []);
});

test("stops when PostgreSQL has no place for a column", async () => {
  await mariadb.query("ALTER TABLE `Team` ADD COLUMN `extra` INT NULL");

  const { source, target } = await open();

  await assert.rejects(check(source, target), {
    problems: ["column Team.extra is missing in PostgreSQL"],
  });
});

test("verification finds changed, missing and additional rows", async () => {
  for (const id of ["u1", "u2", "u3"]) await insertUser(id, `${id}@firma.test`);
  const first = await open();
  await transfer(first.source, first.target);
  await close();
  await postgres.query(`UPDATE "User" SET nick = 'other' WHERE id = 'u1'`);
  await postgres.query(`UPDATE "User" SET id = 'u4' WHERE id = 'u2'`);

  const { source, target } = await open();

  await assert.rejects(
    verify(source, target, await check(source, target)),
    (error: { problems: string[] }) => {
      assert.deepEqual(error.problems.toSorted(), [
        "User u1 has a different content",
        "User u2 is missing in PostgreSQL",
        "User u4 is not in MariaDB",
      ]);
      return true;
    },
  );
});
