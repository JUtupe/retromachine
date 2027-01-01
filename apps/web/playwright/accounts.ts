import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import pg from "pg";

/**
 * Test accounts are written straight into the database, without Google
 * sign-in: a user, their session and a matching access token in the storage
 * state that the browser starts with.
 */

// Must match apps/api/src/auth/session/access-token.service.ts.
const JWT_ISSUER = "retromachina";
const JWT_AUDIENCE = "retromachina-api";
// The app never has to refresh the token: there is no refresh cookie.
const SESSION_TTL_SECONDS = 4 * 60 * 60;
const APP_ORIGIN = "http://localhost:8080";
const LOCAL_DB_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

/** Emails of all test accounts match it, so that they can be cleaned up. */
export const TEST_EMAIL_PATTERN = "e2e-%@retromachina.test";

const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required to create test accounts`);
  return value;
};

/** Accepts only a local database, so no shared one ever gets test accounts. */
export const connect = async (): Promise<pg.Client> => {
  const database = new pg.Client({
    connectionString: requireEnv("DATABASE_URL"),
  });
  if (!LOCAL_DB_HOSTS.has(database.host)) {
    throw new Error(
      `Refusing to use test accounts on the database host "${database.host}"`,
    );
  }
  await database.connect();
  return database;
};

/** Creates a user that is signed in and is not in any team yet. */
export const createAccount = async (database: pg.Client, nick: string) => {
  const id = randomUUID();
  const sessionId = randomUUID();
  const email = `${nick.toLowerCase().replaceAll(" ", "-")}-${id}@retromachina.test`;
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;

  await database.query(
    `INSERT INTO "User" (id, nick, email, email_verified, avatar_link, google_id) VALUES ($1, $2, $3, TRUE, '', $1)`,
    [id, nick, email],
  );
  await database.query(
    `INSERT INTO "AuthSession" (id, user_id, expires_at) VALUES ($1, $2, $3)`,
    // The column has no time zone and holds UTC; pg would send a Date in the
    // time zone of this machine.
    [sessionId, id, new Date(expiresAt * 1000).toISOString()],
  );

  const token = jwt.sign(
    {
      sid: sessionId,
      exp: expiresAt,
      user: { id, nick, email, google_id: id },
    },
    requireEnv("JWT_SECRET"),
    { algorithm: "HS256", issuer: JWT_ISSUER, audience: JWT_AUDIENCE },
  );

  return {
    email,
    /** Access token for calling the API directly. */
    token,
    storageState: {
      cookies: [],
      origins: [
        {
          origin: APP_ORIGIN,
          localStorage: [
            { name: "Bearer", value: token },
            { name: "BearerExpiresAt", value: String(expiresAt * 1000) },
          ],
        },
      ],
    },
  };
};
