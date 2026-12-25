import { type Connection, createConnection } from "mariadb";
import pg from "pg";
import type { Column, Row } from "./values.ts";

const BATCH_SIZE = 200;

type Table = { name: string; key: string[] };

/** Every table of the app; one that others refer to comes before them. */
export const TABLES: Table[] = [
  { name: "User", key: ["id"] },
  { name: "Team", key: ["id"] },
  { name: "TeamUsers", key: ["team_id", "user_id"] },
  { name: "Board", key: ["team_id"] },
  { name: "BoardColumn", key: ["id"] },
  { name: "Retrospective", key: ["id"] },
  { name: "Task", key: ["id"] },
  { name: "ReflectionCard", key: ["id"] },
  { name: "Invite", key: ["id"] },
  { name: "PokerDeck", key: ["id"] },
  { name: "WarmupLink", key: ["id"] },
  { name: "AuthSession", key: ["id"] },
  { name: "AuthRefreshToken", key: ["hash"] },
  { name: "OAuthState", key: ["hash"] },
];

type ColumnsByTable = Map<string, Column[]>;

const groupColumns = (
  rows: { table: string; name: string; type: string }[],
): ColumnsByTable => {
  const tables: ColumnsByTable = new Map();
  for (const { table, name, type } of rows) {
    if (table === "_prisma_migrations") continue;
    tables.set(table, [...(tables.get(table) ?? []), { name, type }]);
  }
  return tables;
};

const COLUMNS_QUERY = `
  SELECT table_name AS "table", column_name AS "name", data_type AS "type"
  FROM information_schema.columns`;

/** The MariaDB side. It opens a read-only transaction and cannot change data. */
export class Source {
  private readonly connection: Connection;

  private constructor(connection: Connection) {
    this.connection = connection;
  }

  static async open(url: string): Promise<Source> {
    const { protocol, hostname, port, username, password, pathname } = new URL(
      url,
    );
    if (protocol !== "mysql:" && protocol !== "mariadb:") {
      throw new Error("SOURCE_DATABASE_URL has to start with mysql://");
    }
    const connection = await createConnection({
      host: hostname,
      port: Number(port) || 3306,
      user: decodeURIComponent(username),
      password: decodeURIComponent(password),
      database: decodeURIComponent(pathname.slice(1)),
      charset: "utf8mb4",
      // Raw values: the conversion belongs to toTargetValue.
      dateStrings: true,
      autoJsonMap: false,
    });
    // One moment in time for all tables, also if something still writes.
    await connection.query(
      "SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ",
    );
    await connection.query(
      "START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY",
    );
    return new Source(connection);
  }

  async columns(): Promise<ColumnsByTable> {
    return groupColumns(
      await this.connection.query(
        `${COLUMNS_QUERY.replaceAll('"', "`")} WHERE table_schema = DATABASE()`,
      ),
    );
  }

  async *rows(table: string, columns: Column[]): AsyncGenerator<Row> {
    const names = columns.map(({ name }) => `\`${name}\``).join(", ");
    yield* this.connection.queryStream(
      `SELECT ${names} FROM \`${table}\``,
    ) as AsyncIterable<Row>;
  }

  close(): Promise<void> {
    return this.connection.end();
  }
}

/** The PostgreSQL side. Everything happens in one transaction. */
export class Target {
  private readonly client: pg.Client;

  private constructor(client: pg.Client) {
    this.client = client;
  }

  static async open(url: string): Promise<Target> {
    const client = new pg.Client({ connectionString: url });
    await client.connect();
    await client.query("BEGIN");
    return new Target(client);
  }

  async columns(): Promise<ColumnsByTable> {
    const { rows } = await this.client.query(
      `${COLUMNS_QUERY} WHERE table_schema = 'public'`,
    );
    return groupColumns(rows);
  }

  /** Keeps the API and other transfers out until this one is over. */
  async lock(): Promise<void> {
    const names = TABLES.map(({ name }) => `"${name}"`).join(", ");
    await this.client.query(`LOCK TABLE ${names} IN EXCLUSIVE MODE`);
  }

  async isEmpty(table: string): Promise<boolean> {
    const { rowCount } = await this.client.query(
      `SELECT 1 FROM "${table}" LIMIT 1`,
    );
    return rowCount === 0;
  }

  async insert(table: string, columns: Column[], rows: Row[]): Promise<void> {
    const names = columns.map(({ name }) => `"${name}"`).join(", ");
    await this.client.query(
      `INSERT INTO "${table}" (${names})
       SELECT ${names} FROM json_populate_recordset(NULL::"${table}", $1::json)`,
      [JSON.stringify(rows)],
    );
  }

  async *rows(table: string, columns: Column[]): AsyncGenerator<Row> {
    const names = columns.map(({ name, type }) =>
      type === "timestamp without time zone"
        ? `to_char("${name}", 'YYYY-MM-DD HH24:MI:SS.MS') AS "${name}"`
        : `"${name}"`,
    );
    await this.client.query(
      `DECLARE transferred CURSOR FOR SELECT ${names.join(", ")} FROM "${table}"`,
    );
    let rows: Row[];
    do {
      ({ rows } = await this.client.query(
        `FETCH ${BATCH_SIZE} FROM transferred`,
      ));
      yield* rows;
    } while (rows.length > 0);
    await this.client.query("CLOSE transferred");
  }

  async commit(): Promise<void> {
    await this.client.query("COMMIT");
    await this.client.query("ANALYZE");
  }

  /** Without a commit the transaction is rolled back. */
  close(): Promise<void> {
    return this.client.end();
  }
}

export async function* inBatches(
  rows: AsyncIterable<Row>,
): AsyncGenerator<Row[]> {
  let batch: Row[] = [];
  for await (const row of rows) {
    batch.push(row);
    if (batch.length === BATCH_SIZE) {
      yield batch;
      batch = [];
    }
  }
  if (batch.length > 0) yield batch;
}
