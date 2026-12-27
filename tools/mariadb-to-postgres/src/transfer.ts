import { createHash } from "node:crypto";
import { inBatches, type Source, TABLES, type Target } from "./databases.ts";
import {
  type Column,
  canonicalJson,
  normalizeEmail,
  type Row,
  toTargetValue,
} from "./values.ts";

export type TableReport = {
  table: string;
  source: number;
  target: number;
  /** Rows with an e-mail or a text that had to change, see toTargetValue. */
  adjusted: number;
};

const MAX_LISTED_PROBLEMS = 50;

/** The transfer cannot go on; each problem is a line for the person at it. */
export class TransferError extends Error {
  readonly problems: string[];

  constructor(message: string, problems: string[]) {
    const listed = problems.slice(0, MAX_LISTED_PROBLEMS);
    const rest = problems.length - listed.length;
    super(
      [
        message,
        ...listed.map((problem) => `  - ${problem}`),
        ...(rest > 0 ? [`  and ${rest} more`] : []),
      ].join("\n"),
    );
    this.name = "TransferError";
    this.problems = problems;
  }
}

const failOn = (message: string, problems: string[]) => {
  if (problems.length > 0) throw new TransferError(message, problems);
};

type Plan = { name: string; key: string[]; columns: Column[] }[];

/** Makes sure that nothing in the source would be left behind. */
export const planTransfer = async (
  source: Source,
  target: Target,
): Promise<Plan> => {
  const from = await source.columns();
  const to = await target.columns();
  const known = new Set(TABLES.map(({ name }) => name));

  failOn("The databases do not match, nothing was transferred:", [
    ...[...from.keys()]
      .filter((table) => !to.has(table))
      .map((table) => `table ${table} is missing in PostgreSQL`),
    ...[...to.keys()]
      .filter((table) => !known.has(table))
      .map((table) => `table ${table} is missing in TABLES in databases.ts`),
    ...[...from].flatMap(([table, columns]) => {
      const names = new Set(to.get(table)?.map(({ name }) => name));
      return columns
        .filter(({ name }) => to.has(table) && !names.has(name))
        .map(({ name }) => `column ${table}.${name} is missing in PostgreSQL`);
    }),
  ]);

  return TABLES.flatMap(({ name, key }) => {
    const names = new Set(from.get(name)?.map((column) => column.name));
    const columns = to.get(name)?.filter((column) => names.has(column.name));
    return columns?.length ? [{ name, key, columns }] : [];
  });
};

/** Two addresses that MariaDB kept apart may be the same one after this. */
const checkEmails = async (source: Source, plan: Plan) => {
  const problems: string[] = [];
  const findRepeated = async (table: string, scope: string[]) => {
    const columns = plan.find(({ name }) => name === table)?.columns;
    if (!columns) return;

    const ids = new Map<string, string[]>();
    for await (const row of source.rows(table, columns)) {
      const address = [
        ...scope.map((name) => row[name]),
        normalizeEmail(String(row.email)),
      ].join("\n");
      ids.set(address, [...(ids.get(address) ?? []), String(row.id)]);
    }
    for (const repeated of ids.values()) {
      if (repeated.length > 1) {
        problems.push(`${table} rows ${repeated.join(", ")} share an e-mail`);
      }
    }
  };
  await findRepeated("User", []);
  await findRepeated("Invite", ["team_id"]);

  failOn(
    "Some e-mails differ only in letter case or spaces. Merge or remove them in MariaDB first:",
    problems,
  );
};

export const countRunningRetros = async (
  source: Source,
  plan: Plan,
): Promise<number> => {
  let running = 0;
  const retros = plan.find(({ name }) => name === "Retrospective");
  for await (const row of source.rows(
    "Retrospective",
    retros?.columns.filter(({ name }) => name === "is_running") ?? [],
  )) {
    if (Number(row.is_running) !== 0) running++;
  }
  return running;
};

/** Reads the source only. */
export const check = async (source: Source, target: Target): Promise<Plan> => {
  const plan = await planTransfer(source, target);
  await checkEmails(source, plan);
  return plan;
};

const convertRow = (columns: Column[], row: Row): Row =>
  Object.fromEntries(
    columns.map((column) => [
      column.name,
      toTargetValue(column, row[column.name]),
    ]),
  );

const isAdjusted = (columns: Column[], row: Row, converted: Row): boolean =>
  columns.some(({ name, type }) => {
    if (row[name] === null) return false;
    if (type === "jsonb") {
      return (
        canonicalJson(JSON.parse(String(row[name]))) !==
        canonicalJson(converted[name])
      );
    }
    return typeof converted[name] === "string" && converted[name] !== row[name];
  });

const describeKey = (key: string[], row: Row): string =>
  key.map((name) => row[name]).join(" / ");

const digest = (row: Row): string =>
  createHash("sha256").update(canonicalJson(row)).digest("base64");

/** Compares every row and every column, not only the number of rows. */
export const verify = async (
  source: Source,
  target: Target,
  plan: Plan,
): Promise<TableReport[]> => {
  const problems: string[] = [];
  const reports: TableReport[] = [];

  for (const { name, key, columns } of plan) {
    const report = { table: name, source: 0, target: 0, adjusted: 0 };
    const expected = new Map<string, string>();
    for await (const row of source.rows(name, columns)) {
      const converted = convertRow(columns, row);
      expected.set(describeKey(key, converted), digest(converted));
      report.source++;
      if (isAdjusted(columns, row, converted)) report.adjusted++;
    }
    for await (const row of target.rows(name, columns)) {
      const rowKey = describeKey(key, row);
      const expectedDigest = expected.get(rowKey);
      if (!expectedDigest) problems.push(`${name} ${rowKey} is not in MariaDB`);
      else if (expectedDigest !== digest(row))
        problems.push(`${name} ${rowKey} has a different content`);
      expected.delete(rowKey);
      report.target++;
    }
    for (const rowKey of expected.keys()) {
      problems.push(`${name} ${rowKey} is missing in PostgreSQL`);
    }
    if (report.source !== report.target) {
      problems.push(
        `${name} has ${report.source} rows in MariaDB and ${report.target} in PostgreSQL`,
      );
    }
    reports.push(report);
  }

  failOn("The databases differ:", problems);
  return reports;
};

/** Copies and verifies everything, or leaves PostgreSQL as it was. */
export const transfer = async (
  source: Source,
  target: Target,
): Promise<TableReport[]> => {
  const plan = await check(source, target);
  await target.lock();

  const filled: string[] = [];
  for (const { name } of TABLES) {
    if (!(await target.isEmpty(name))) filled.push(`table ${name} has rows`);
  }
  failOn(
    "PostgreSQL already holds data and it was not touched. Transfer to a freshly migrated database:",
    filled,
  );

  for (const { name, columns } of plan) {
    for await (const rows of inBatches(source.rows(name, columns))) {
      await target.insert(
        name,
        columns,
        rows.map((row) => convertRow(columns, row)),
      );
    }
  }

  const reports = await verify(source, target, plan);
  await target.commit();
  return reports;
};
