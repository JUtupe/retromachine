/** A value the test cannot go on without. */
export const present = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) {
    throw new Error("Expected a value to be present");
  }
  return value;
};

/** Arguments of a faked Prisma call, which reads only some of them. */
export type PrismaArgs = Record<
  "where" | "data" | "include" | "select",
  // biome-ignore lint/suspicious/noExplicitAny: the fakes cover only a part of Prisma's types
  any
>;
