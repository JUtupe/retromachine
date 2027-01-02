import { Logger } from "@nestjs/common";
import type { JwtService } from "@nestjs/jwt";
import type { Socket } from "socket.io";
import { BoardGateway } from "../board/application/board.gateway";
import { PokerGateway } from "../poker/application/poker.gateway";
import { PrismaService } from "../prisma/prisma.service";
import { ReactionRelay } from "../retro/application/reaction.relay";
import { RetroGateway } from "../retro/application/retro.gateway";
import { SimilarCardsFinder } from "../retro/application/similar-cards.finder";
import { WarmupRunner } from "../retro/application/warmup.runner";
import { TeamSocketAccessService } from "./team-socket-access.service";

jest.mock("../prisma/prisma.service", () => ({ PrismaService: class {} }));

const createGateways = (prisma: object, jwt: object, access: object) => [
  new BoardGateway(
    prisma as unknown as PrismaService,
    jwt as unknown as JwtService,
    access as unknown as TeamSocketAccessService,
  ),
  new RetroGateway(
    prisma as unknown as PrismaService,
    jwt as unknown as JwtService,
    { persist: jest.fn() } as never,
    access as unknown as TeamSocketAccessService,
    new WarmupRunner(),
    new ReactionRelay(),
    new SimilarCardsFinder(),
  ),
  new PokerGateway(
    prisma as unknown as PrismaService,
    jwt as unknown as JwtService,
    access as unknown as TeamSocketAccessService,
  ),
];
const createClient = () =>
  ({
    id: "socket",
    handshake: {
      query: { team_id: "team", retro_id: "retro" },
      headers: { authorization: "token" },
    },
    emit: jest.fn(),
    disconnect: jest.fn(),
  }) as unknown as Socket;

describe("gateway invalid token termination", () => {
  it.each([
    "JsonWebTokenError",
    "TokenExpiredError",
    "invalid-user",
  ])("fails closed on %s without database calls or rejected promises", async (reason) => {
    const prisma = { user: { findUnique: jest.fn(), findFirst: jest.fn() } };
    const access = { unregister: jest.fn(), register: jest.fn() };
    const jwt = {
      verify: () => {
        if (reason === "invalid-user")
          return { user: { id: [], google_id: {} } };
        const error = new Error("synthetic-invalid-token");
        error.name = reason;
        throw error;
      },
    };
    for (const gateway of createGateways(prisma, jwt, access)) {
      const client = createClient();
      await expect(gateway.handleConnection(client)).resolves.toBeUndefined();
      expect(client.disconnect).toHaveBeenCalled();
      expect(client.emit).toHaveBeenCalledTimes(1);
      expect(client.emit).toHaveBeenCalledWith("error", {
        type: "JwtError",
        message: "JWT must be provided!",
      });
    }
    expect(prisma.user.findFirst).not.toHaveBeenCalled();
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(access.register).not.toHaveBeenCalled();
  });
});

describe("gateway connections that cannot be finished", () => {
  const claims = {
    exp: Math.floor(Date.now() / 1000) + 900,
    sid: "session",
    user: { id: "user", google_id: "google" },
  };
  const connectEverywhere = async (findUnique: jest.Mock) => {
    const access = { unregister: jest.fn(), register: jest.fn() };
    const clients: Socket[] = [];
    for (const gateway of createGateways(
      { user: { findUnique } },
      { verify: () => claims },
      access,
    )) {
      if (gateway instanceof RetroGateway) {
        await gateway.addRetroRoom("retro", "team", []);
      }
      const client = createClient();
      await gateway.handleConnection(client);
      clients.push(client);
    }
    expect(access.register).not.toHaveBeenCalled();
    return clients;
  };

  it.each([
    [null, "UserNotFound", "User (user) not found"],
    [
      { id: "user", TeamUsers: [] },
      "Unauthorized",
      "User (user) is not in team (team)",
    ],
  ])("refuses %j", async (user, type, message) => {
    const clients = await connectEverywhere(jest.fn(async () => user));

    for (const client of clients) {
      expect(client.emit).toHaveBeenCalledWith("error", { type, message });
      expect(client.disconnect).toHaveBeenCalled();
    }
  });

  it("does not tell the client about a failed database query", async () => {
    Logger.overrideLogger(false);
    const clients = await connectEverywhere(
      jest.fn().mockRejectedValue(new Error("secret-database-host")),
    );

    for (const client of clients) {
      expect(client.emit).toHaveBeenCalledWith("error", {
        type: "Unauthorized",
        message: "Connection rejected",
      });
      expect(client.disconnect).toHaveBeenCalled();
    }
  });
});
