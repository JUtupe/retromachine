import { Injectable, UseGuards } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import {
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import type {
  ClearPokerTableCommand,
  PokerCommands,
  RevealPokerCardsCommand,
  SelectPokerCardCommand,
  SelectPokerDeckCommand,
} from "shared/model/poker/poker.commands";
import type { PokerEvents } from "shared/model/poker/poker.events";
import type { PokerDeck } from "shared/model/poker/poker.types";
import type { MessageHandlers } from "shared/model/socket";
import { Server, Socket } from "socket.io";
import { PrismaService } from "../../prisma/prisma.service";
import { gatewayCors } from "../../security/gateway-cors";
import { createCommandDecorator } from "../../security/socket-command";
import {
  authenticateSocket,
  findTeamMember,
  getHandshakeId,
  refuseConnection,
} from "../../security/socket-handshake";
import { TeamSocketGuard } from "../../security/team-socket.guard";
import { TeamSocketAccessService } from "../../security/team-socket-access.service";
import { PokerRoom } from "../domain/model/pokerRoom.object";
import {
  findPokerDeck,
  findRememberedPokerDeck,
  rememberPokerDeck,
} from "../poker-decks";

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const PokerCommand = createCommandDecorator<PokerCommands>();

type ConnectedUser = {
  roomId: string;
  userId: string;
};

@Injectable()
@UseGuards(TeamSocketGuard)
@WebSocketGateway(3001, { cors: gatewayCors, namespace: "poker" })
export class PokerGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server<MessageHandlers<PokerCommands>, MessageHandlers<PokerEvents>>;

  private readonly users = new Map<string, ConnectedUser>();
  private readonly rooms = new Map<string, PokerRoom>();

  constructor(
    private readonly prismaService: PrismaService,
    private readonly jwtService: JwtService,
    private readonly accessService: TeamSocketAccessService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const teamId = getHandshakeId(client, "team_id");
      const { id: userId } = authenticateSocket(client, this.jwtService);
      const { user, role } = await findTeamMember(
        this.prismaService,
        teamId,
        userId,
      );

      const room = await this.getOrOpenRoom(teamId);
      room.addUser(client.id, {
        userId: user.id,
        nick: user.nick,
        avatarLink: user.avatar_link,
        role,
      });
      this.users.set(client.id, { roomId: room.id, userId: user.id });
      this.accessService.register(client, teamId, user.id, (role) => {
        const connected = room.connectedUsers.get(client.id);
        if (connected) connected.role = role;
      });
      await this.accessService.authorize(client);

      await client.join(room.id);
      this.emitSync(room);
    } catch (reason) {
      this.handleDisconnect(client);
      refuseConnection(client, reason);
    }
  }

  @PokerCommand("command_select_deck")
  async handleSelectDeck(client: Socket, payload: SelectPokerDeckCommand) {
    const room = this.getClientRoom(client);
    if (!room || !isPlainObject(payload)) return;

    const deck = await findPokerDeck(
      this.prismaService,
      room.id,
      payload.deckId,
    );
    // The client may have left while the deck was being loaded.
    if (!deck || this.getClientRoom(client) !== room) return;

    room.selectDeck(deck);
    this.emitSync(room);
    await rememberPokerDeck(this.prismaService, room.id, deck.id);
  }

  /**
   * Returns the team's open room or opens a new one with the deck the team
   * used last, so the choice survives the room closing when everybody leaves.
   */
  private async getOrOpenRoom(teamId: string) {
    const openRoom = this.rooms.get(teamId);
    if (openRoom) return openRoom;

    const deck = await findRememberedPokerDeck(this.prismaService, teamId);
    // Another connection may have opened the room while the deck was loading.
    const room = this.rooms.get(teamId) ?? new PokerRoom(teamId);
    if (deck && !this.rooms.has(teamId)) room.selectDeck(deck);
    this.rooms.set(teamId, room);
    return room;
  }

  /** Pushes an edited team deck to the room if the team is playing with it. */
  notifyDeckUpdated(teamId: string, deck: PokerDeck) {
    const room = this.rooms.get(teamId);
    if (room?.updateDeck(deck)) this.emitSync(room);
  }

  /** Moves the room back to the default deck if its active deck was deleted. */
  notifyDeckRemoved(teamId: string, deckId: string) {
    const room = this.rooms.get(teamId);
    if (!room?.removeDeck(deckId)) return;

    this.server.to(room.id).emit("event_poker_table_cleared");
    this.emitSync(room);
  }

  @PokerCommand("command_select_card")
  handleSelectCard(client: Socket, payload: SelectPokerCardCommand) {
    const connection = this.users.get(client.id);
    const room = this.getClientRoom(client);
    if (!connection || !room || !isPlainObject(payload)) return;

    if (!room.selectCard(connection.userId, payload.card)) return;

    this.emitSync(room);
  }

  @PokerCommand("command_reveal_cards")
  handleRevealCards(client: Socket, _payload: RevealPokerCardsCommand) {
    const room = this.getClientRoom(client);
    if (!room) return;

    room.revealCards();
    this.emitSync(room);
  }

  @PokerCommand("command_clear_table")
  handleClearTable(client: Socket, _payload: ClearPokerTableCommand) {
    const room = this.getClientRoom(client);
    if (!room) return;

    room.clearTable();
    this.server.to(room.id).emit("event_poker_table_cleared");
    this.emitSync(room);
  }

  handleDisconnect(client: Socket) {
    this.accessService.unregister(client);
    const connection = this.users.get(client.id);
    if (!connection) return;

    const room = this.rooms.get(connection.roomId);
    this.users.delete(client.id);
    if (!room) return;

    room.removeUser(client.id);
    this.emitSync(room);

    if (room.connectedUsers.size === 0) {
      this.rooms.delete(room.id);
    }
  }

  private emitSync(room: PokerRoom) {
    for (const [socketId, user] of room.connectedUsers) {
      this.server
        .to(socketId)
        .emit("event_poker_sync", room.getRoomSyncData(user.userId));
    }
  }

  private getClientRoom(client: Socket) {
    const connection = this.users.get(client.id);
    if (!connection) return undefined;

    return this.rooms.get(connection.roomId);
  }
}
