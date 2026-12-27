/** What a value has to become for its PostgreSQL column. */
export type Column = { name: string; type: string };

/** A row as both databases should show it once the data is transferred. */
export type Row = Record<string, unknown>;

/** Same as normalizeEmail in packages/shared, which the API compares with. */
export const normalizeEmail = (email: string): string =>
  email.trim().toLowerCase();

/** MariaDB stores NUL characters, PostgreSQL refuses them. */
const cleanText = (text: string): string => text.replaceAll("\u0000", "");

const cleanJson = (text: string): unknown =>
  JSON.parse(text, (_key, item) =>
    typeof item === "string" ? cleanText(item) : item,
  );

export const toTargetValue = (
  { name, type }: Column,
  value: unknown,
): unknown => {
  if (value === null) return null;

  switch (type) {
    case "boolean":
      return Number(value) !== 0;
    case "integer":
      return Number(value);
    case "jsonb":
      return cleanJson(String(value));
    case "timestamp without time zone":
      // Both columns hold UTC without a time zone. The text goes through as it
      // is, so no Date can shift it to the time zone of this machine.
      return String(value);
    default: {
      const text = cleanText(String(value));
      return name === "email" ? normalizeEmail(text) : text;
    }
  }
};

/** JSON with sorted keys: jsonb does not keep the order in which they came. */
export const canonicalJson = (value: unknown): string =>
  JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(
          Object.entries(item).sort(([a], [b]) => (a < b ? -1 : 1)),
        )
      : item,
  );
