import type { Prisma } from "generated/prisma/client";

/**
 * A detached, JSON-safe copy of the value for a `jsonb` column. PostgreSQL
 * refuses the whole document because of one NUL character or one half of a
 * surrogate pair, which is what a length limit leaves of an emoji it cuts.
 */
export const toJsonb = (value: unknown): Prisma.InputJsonValue =>
  JSON.parse(JSON.stringify(value), (_key, item) =>
    typeof item === "string"
      ? item.replaceAll("\u0000", "").toWellFormed()
      : item,
  );
