import { Source, Target } from "./databases.ts";
import {
  check,
  countRunningRetros,
  type TableReport,
  TransferError,
  transfer,
  verify,
} from "./transfer.ts";

const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new TransferError(`${name} is not set`, []);
  return value;
};

const printReports = (reports: TableReport[]) => {
  console.table(
    Object.fromEntries(
      reports.map(({ table, source, target, adjusted }) => [
        table,
        { MariaDB: source, PostgreSQL: target, adjusted },
      ]),
    ),
  );
};

const commands = {
  async check(source: Source, target: Target) {
    const plan = await check(source, target);
    const running = await countRunningRetros(source, plan);
    if (running > 0) {
      console.warn(
        `${running} retrospectives are still running. They will be restored when the API starts, but it is better to wait until they end.`,
      );
    }
    console.log("The data can be transferred.");
  },
  async transfer(source: Source, target: Target) {
    printReports(await transfer(source, target));
    console.log("Transferred and verified, every row matches.");
  },
  async verify(source: Source, target: Target) {
    printReports(await verify(source, target, await check(source, target)));
    console.log("Every row matches.");
  },
};

const main = async () => {
  const [name] = process.argv.slice(2);
  if (!Object.hasOwn(commands, name ?? "")) {
    throw new TransferError("Use one of: check, transfer, verify", []);
  }
  const source = await Source.open(requireEnv("SOURCE_DATABASE_URL"));
  try {
    const target = await Target.open(requireEnv("TARGET_DATABASE_URL"));
    try {
      await commands[name as keyof typeof commands](source, target);
    } finally {
      await target.close();
    }
  } finally {
    await source.close();
  }
};

main().catch((error) => {
  // Drivers may put a whole row or the password into other fields than these.
  console.error(
    error instanceof Error ? `${error.name}: ${error.message}` : "Failed",
  );
  process.exitCode = 1;
});
