import { Logger } from "@nestjs/common";
import { type JwtService } from "@nestjs/jwt";
import { WsException } from "@nestjs/websockets";
import { ErrorTypes } from "shared/model/retro/ErrorTypes";
import type { SocketErrorEvent } from "shared/model/socket";
import type { Socket } from "socket.io";
import { verifyAccessToken } from "../auth/session/access-token.service";
import type { PrismaService } from "../prisma/prisma.service";

const logger = new Logger("SocketHandshake");

/** Ends the handshake; the client gets the type and the message. */
export class HandshakeError extends Error {
  constructor(
    readonly type: ErrorTypes,
    message: string,
  ) {
    super(message);
  }
}

/** The team or the retro that the client asks to connect to. */
export const getHandshakeId = (
  client: Socket,
  field: "team_id" | "retro_id",
): string => {
  const id = client.handshake.query[field];
  if (typeof id !== "string" || id.trim().length === 0) {
    throw new HandshakeError(ErrorTypes.Unauthorized, `Invalid ${field}`);
  }
  return id;
};

/** Checks the access token and keeps its claims for TeamSocketAccessService. */
export const authenticateSocket = (client: Socket, jwt: JwtService) => {
  try {
    const claims = verifyAccessToken(
      jwt,
      client.handshake.headers.authorization,
    );
    client.data ??= {};
    client.data.authClaims = claims;
    return claims.user;
  } catch {
    throw new HandshakeError(ErrorTypes.JwtError, "JWT must be provided!");
  }
};

export const findTeamMember = async (
  prisma: PrismaService,
  teamId: string,
  userId: string,
) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { TeamUsers: { where: { team_id: teamId } } },
  });
  if (!user) {
    throw new HandshakeError(
      ErrorTypes.UserNotFound,
      `User (${userId}) not found`,
    );
  }

  const membership = user.TeamUsers.at(0);
  if (!membership) {
    throw new HandshakeError(
      ErrorTypes.Unauthorized,
      `User (${userId}) is not in team (${teamId})`,
    );
  }
  return { user, role: membership.role };
};

/** Tells the client why it cannot connect. Only expected reasons go out. */
export const refuseConnection = (client: Socket, reason: unknown) => {
  const isExpected =
    reason instanceof HandshakeError || reason instanceof WsException;
  if (!isExpected) {
    // Without the message: it may hold details of the database.
    const name = reason instanceof Error ? reason.name : typeof reason;
    logger.error(`Could not connect a client (${name})`);
  }

  const event: SocketErrorEvent = {
    type:
      reason instanceof HandshakeError ? reason.type : ErrorTypes.Unauthorized,
    message: isExpected ? reason.message : "Connection rejected",
  };
  client.emit("error", event);
  client.disconnect();
};
