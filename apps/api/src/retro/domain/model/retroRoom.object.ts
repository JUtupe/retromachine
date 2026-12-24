import { User as DBUser, Task } from "generated/prisma/client";
import { RoomState, RoomSyncEvent } from "shared/model/retro/retro.events";
import type { RetroPerson } from "shared/model/retro/retro.response";
import {
  Card,
  RetroColumn,
  User,
  Vote,
} from "shared/model/retro/retroRoom.interface";
import { UserRole } from "shared/model/user/user.role";
import { isWarmupGameId, type WarmupState } from "shared/model/warmup/warmup";
import { createWarmupState, Warmup } from "./warmup.object";

type RetroTask = Task & { parentCardId: string };
type SerializedRetroTask = Omit<RetroTask, "created_at" | "updated_at"> & {
  created_at: string;
  updated_at: string;
};
type SocketId = string;

/** Until the grouping starts, nobody may read what the others wrote. */
export const areCardsSecret = (roomState: RoomState): boolean =>
  roomState === "warmup" || roomState === "reflection";

/**
 * Durable, JSON-safe room state. Socket presence and inactivity metadata are transient.
 * Add new fields as optional and keep `version`: rooms saved before a deployment
 * (and read after a rollback) must still restore, otherwise their retro is ended.
 */
export interface RetroRoomSnapshotV1 {
  version: 1;
  retroColumns: RetroColumn[];
  roomState: RoomState;
  timerEnds: number | null;
  cards: Card[];
  createdDate: string;
  slotMachineVisible: boolean;
  userIdsQueue: string[];
  highlightedUserId: string | null;
  maxVotes: number;
  votes: Vote[];
  discussionCardId: string | null;
  tasks: SerializedRetroTask[];
  /**
   * The warmup saved by versions that drew links to external games. They still
   * read it after a rollback, so rooms with a warmup keep this stand-in.
   */
  warmup?: unknown;
  warmupGame?: WarmupState | null;
  /** Who has been in the room. Missing in rooms saved before it was recorded. */
  attendance?: { userIds: string[]; isComplete: boolean };
  /** Names and avatars from the end of the retro. Missing until it is over. */
  people?: RetroPerson[];
}

export type RetroRoomSnapshot = RetroRoomSnapshotV1;

const LEGACY_WARMUP = {
  candidates: [],
  status: "revealed",
  selectedWarmupId: null,
  result: null,
  spinEndsAt: null,
  sharedRoomUrl: null,
  sharedRoomUrlRevision: 0,
  sharedRoomUrlUpdatedBy: null,
};

const restoreWarmup = (snapshot: RetroRoomSnapshot): WarmupState | null => {
  const { warmup, warmupGame } = snapshot;
  if (!warmupGame) return warmup ? createWarmupState() : null;

  const isKnownGame =
    warmupGame.gameId === null || isWarmupGameId(warmupGame.gameId);
  return isKnownGame ? warmupGame : createWarmupState();
};

export class RetroRoom {
  connectedUsers: Map<SocketId, User> = new Map();

  /** Everyone who has been in the room, including those who already left. */
  participantIds: Set<string> = new Set();
  /** False when the room was saved by a version that did not record attendance. */
  isAttendanceComplete = true;
  /** Names and avatars for the archive, set when the retro ends. */
  people?: RetroPerson[];

  roomState: RoomState = "reflection";
  timerEnds?: number = null;
  cards: Card[] = [];

  createdDate: Date = new Date();
  lastDisconnectionDate: Date = new Date();

  // group
  slotMachineVisible = false;
  userIdsQueue: Set<string> = new Set();
  highlightedUserId: string | null = null;
  maxVotes?: number = 3;

  // vote
  votes: Vote[] = [];

  // discuss
  discussionCardId = null;
  tasks: RetroTask[] = [];

  readonly warmup: Warmup | null;

  constructor(
    public id: string,
    public teamId: string,
    public retroColumns: RetroColumn[],
    warmup: WarmupState | null = null,
  ) {
    this.warmup = warmup && new Warmup(warmup);
    this.roomState = warmup ? "warmup" : "reflection";
  }

  changeColumnName(columnId: string, name: string) {
    const column = this.retroColumns.find((item) => item.id === columnId);
    if (!column) return false;
    column.name = name;
    return true;
  }

  changeColumnDescription(columnId: string, description: string) {
    const column = this.retroColumns.find((item) => item.id === columnId);
    if (!column) return false;
    column.description = description;
    return true;
  }

  reorderColumns(fromColumnId: string, toColumnId: string) {
    const fromIndex = this.retroColumns.findIndex(
      (column) => column.id === fromColumnId,
    );
    const toIndex = this.retroColumns.findIndex(
      (column) => column.id === toColumnId,
    );
    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
      return false;
    }

    const [column] = this.retroColumns.splice(fromIndex, 1);
    this.retroColumns.splice(toIndex, 0, column);
    return true;
  }

  // Socket IDs, who is online now and typing indicators are deliberately transient.
  getSnapshot(): RetroRoomSnapshot {
    return {
      version: 1,
      retroColumns: this.retroColumns.map((column) => ({
        ...column,
        isWriting: false,
        teamCardsAmount: 0,
      })),
      roomState: this.roomState,
      timerEnds: this.timerEnds,
      cards: this.cards,
      createdDate: this.createdDate.toISOString(),
      slotMachineVisible: this.slotMachineVisible,
      userIdsQueue: Array.from(this.userIdsQueue),
      highlightedUserId: this.highlightedUserId ?? null,
      maxVotes: this.maxVotes,
      votes: this.votes,
      discussionCardId: this.discussionCardId,
      tasks: this.tasks.map((task) => ({
        ...task,
        created_at: task.created_at.toISOString(),
        updated_at: task.updated_at.toISOString(),
      })),
      warmup: this.warmup && LEGACY_WARMUP,
      warmupGame: this.warmup?.toState() ?? null,
      attendance: {
        userIds: Array.from(this.participantIds),
        isComplete: this.isAttendanceComplete,
      },
      people: this.people,
    };
  }

  static restore(id: string, teamId: string, snapshot: RetroRoomSnapshot) {
    if (snapshot.version !== 1) {
      throw new Error(
        `Unsupported retrospective snapshot version: ${snapshot.version}`,
      );
    }
    const room = new RetroRoom(
      id,
      teamId,
      snapshot.retroColumns,
      restoreWarmup(snapshot),
    );
    room.roomState = snapshot.roomState;
    room.timerEnds = snapshot.timerEnds;
    room.cards = snapshot.cards;
    room.createdDate = new Date(snapshot.createdDate);
    room.slotMachineVisible = snapshot.slotMachineVisible;
    room.userIdsQueue = new Set(snapshot.userIdsQueue);
    room.highlightedUserId = snapshot.highlightedUserId;
    room.maxVotes = snapshot.maxVotes;
    room.votes = snapshot.votes;
    room.discussionCardId = snapshot.discussionCardId;
    room.tasks = snapshot.tasks.map((task) => ({
      ...task,
      created_at: new Date(task.created_at),
      updated_at: new Date(task.updated_at),
    }));
    // Without saved attendance only those who left a trace surely were there.
    room.participantIds = new Set(
      snapshot.attendance?.userIds ?? [
        ...snapshot.cards.map((card) => card.authorId),
        ...snapshot.votes.map((vote) => vote.voterId),
      ],
    );
    room.isAttendanceComplete = snapshot.attendance?.isComplete ?? false;
    room.warmup?.advance();
    // Allow reconnecting clients a full inactivity window after startup.
    room.lastDisconnectionDate = new Date();
    return room;
  }

  getRoomSyncData() {
    const users = this.getUsers();

    const roomData: RoomSyncEvent = {
      id: this.id,
      teamId: this.teamId,
      createdDate: this.createdDate,
      maxVotes: this.maxVotes,
      usersReady: users.filter((user) => user.isReady).length,
      roomState: this.roomState,
      timerEnds: this.timerEnds,
      cards: this.cards,
      votes: this.votes,
      discussionCardId: this.discussionCardId,
      slotMachineVisible: this.slotMachineVisible,
      highlightedUserId: this.highlightedUserId,
      tasks: this.tasks.map((task) => {
        return {
          id: task.id,
          description: task.description,
          ownerId: task.owner_id,
          parentCardId: task.parentCardId,
        };
      }),
      retroColumns: this.retroColumns.map(({ id, name, description }) => ({
        id,
        name,
        description,
        isWriting: users.some((user) => user.writingInColumns.has(id)),
        teamCardsAmount: this.cards.filter((card) => card.columnId === id)
          .length,
      })),
      users: users.map((user) => {
        return {
          userId: user.userId,
          avatar_link: user.avatar_link,
          isReady: user.isReady,
          role: user.role,
          isCreatingTask: user.isCreatingTask,
          writingInColumns: new Set<string>(),
        };
      }),
      serverTime: new Date().valueOf(),
      warmup: this.warmup?.toState() ?? null,
    };

    return roomData;
  }

  setVoteAmount(value: number) {
    this.maxVotes = value;

    const userVotes = {};

    const votesCopy = [...this.votes];
    votesCopy.reverse();

    const filteredVotes = votesCopy.filter((vote) => {
      let voter = userVotes[vote.voterId];

      if (!voter) {
        userVotes[vote.voterId] = { amount: 0 };
        voter = userVotes[vote.voterId];
      }

      if (voter.amount < this.maxVotes) {
        userVotes[vote.voterId].amount++;
        return true;
      }

      return false;
    });

    filteredVotes.reverse();
    this.votes = filteredVotes;
  }

  onTeamUserAdded(userId: string) {
    this.userIdsQueue.add(userId);
  }

  onTeamUserRemoved(userId: string) {
    const connectedUsers = Array.from(this.connectedUsers.entries()).filter(
      ([_, localUser]) => {
        return localUser.userId === userId;
      },
    );
    for (const connectedUser of connectedUsers) {
      this.connectedUsers.delete(connectedUser[0]);
    }

    this.userIdsQueue.delete(userId);
    this.votes = this.votes.filter((vote) => vote.voterId !== userId);
    // Their tasks stay on the board without an owner, so they stay here too.
    this.tasks = this.tasks.map((task) =>
      task.owner_id === userId ? { ...task, owner_id: null } : task,
    );
    for (const card of this.cards.filter((it) => it.authorId === userId)) {
      this.removeCard(card);
    }

    if (this.highlightedUserId === userId) {
      this.highlightedUserId = null;
    }
  }

  addUser(socketId: string, user: DBUser, role: UserRole) {
    // Another tab, or a new connection made before the old one timed out.
    const present = this.getUsers().find((it) => it.userId === user.id);

    this.connectedUsers.set(
      socketId,
      present ?? {
        userId: user.id,
        avatar_link: user.avatar_link,
        role: role,
        isReady: false,
        isCreatingTask: false,
        writingInColumns: new Set<string>(),
      },
    );
  }

  /** Everyone in the room, once each even with a few connections. */
  getUsers(): User[] {
    return Array.from(new Set(this.connectedUsers.values()));
  }

  /** Unlike `connectedUsers`, participants stay after they leave. */
  addParticipant(userId: string) {
    this.participantIds.add(userId);
  }

  /** Closes one connection; the user stays while they have another one. */
  removeUser(socketId: string) {
    const user = this.connectedUsers.get(socketId);
    if (!user) return;

    this.connectedUsers.delete(socketId);
    this.lastDisconnectionDate = new Date();
    // The closed connection can no longer say that they stopped writing.
    user.writingInColumns.clear();
    user.isCreatingTask = false;
  }

  /** Only the author may delete a card. */
  deleteCard(cardId: string, authorId: string): boolean {
    const card = this.cards.find(
      (it) => it.id === cardId && it.authorId === authorId,
    );
    if (!card) return false;
    this.removeCard(card);
    return true;
  }

  addCardToCard(parentCardId: string, cardId: string): boolean {
    const card = this.cards.find((it) => it.id === cardId);
    const parentCard = this.cards.find((it) => it.id === parentCardId);
    if (
      !card ||
      !parentCard ||
      !this.retroColumns.some((column) => column.id === parentCard.columnId) ||
      card.id === parentCardId ||
      card.parentCardId === parentCardId ||
      parentCard.parentCardId !== null
    ) {
      return false;
    }

    const childCards = this.cards.filter((it) => it.parentCardId === cardId);

    for (const childCard of childCards) {
      this.pushCardToEnd(childCard.id);
      childCard.parentCardId = parentCardId;
      childCard.columnId = parentCard.columnId;
    }

    card.parentCardId = parentCardId;
    card.columnId = parentCard.columnId;
    return true;
  }

  addVote(userId: string, parentCardId: string) {
    this.votes.unshift({
      parentCardId,
      voterId: userId,
    });
  }

  addTask(task: RetroTask) {
    this.tasks.push(task);
  }

  moveCardToColumn(cardId: string, columnId: string): boolean {
    if (
      !this.cards.some((card) => card.id === cardId) ||
      !this.retroColumns.some((column) => column.id === columnId)
    ) {
      return false;
    }
    const card = this.pushCardToEnd(cardId);
    if (!card) return false;
    card.columnId = columnId;

    if (!card.parentCardId) {
      const groupedCards = this.cards.filter(
        (_card) => _card.parentCardId === card.id,
      );
      for (const card1 of groupedCards) {
        card1.columnId = columnId;
      }
    }

    card.parentCardId = null;
    return true;
  }

  deleteTask(taskId: string) {
    this.tasks = this.tasks.filter((task) => task.id !== taskId);
  }

  /** Takes back a vote for the topic, whichever of its cards it was given to. */
  removeVote(userId: string, cardId: string): boolean {
    const topicId = this.getTopicId(cardId);
    if (!topicId) return false;

    const voteIndex = this.votes.findIndex(
      (vote) =>
        vote.voterId === userId &&
        this.getTopicId(vote.parentCardId) === topicId,
    );
    if (voteIndex === -1) return false;
    this.votes.splice(voteIndex, 1);
    return true;
  }

  changeState(roomState: RoomState) {
    if (this.roomState === "warmup") this.warmup?.leave();
    this.timerEnds = null;
    this.roomState = roomState;

    this.clearUsersReady();

    if (roomState === "discuss") {
      this.initDiscussionCard();
    }
    if (roomState !== "group") {
      this.slotMachineVisible = false;
    }
  }

  updateTask(task: Task) {
    this.tasks = this.tasks.map((t) => {
      return t.id === task.id ? { ...t, ...task } : t;
    });
  }

  changeDiscussionCard(cardId: string): boolean {
    const card = this.cards.find((item) => item.id === cardId);
    if (
      !card ||
      card.parentCardId !== null ||
      cardId === this.discussionCardId
    ) {
      return false;
    }
    this.discussionCardId = cardId;
    this.clearUsersReady();
    return true;
  }

  pushCardToEnd(cardId: string): Card | undefined {
    const cardIndex = this.cards.findIndex((item) => item.id === cardId);
    if (cardIndex === -1) return undefined;
    const [card] = this.cards.splice(cardIndex, 1);
    this.cards.push(card);

    return card;
  }

  /** The id of the card that leads the topic with this card. */
  private getTopicId(cardId: string): string | undefined {
    const card = this.cards.find((it) => it.id === cardId);
    return card?.parentCardId ?? card?.id;
  }

  /** The rest of the topic stays together and keeps its votes and tasks. */
  private removeCard(removed: Card) {
    this.cards = this.cards.filter((card) => card !== removed);

    const followers = this.cards.filter(
      (card) => card.parentCardId === removed.id,
    );
    const leaderId = removed.parentCardId ?? followers[0]?.id;
    if (!leaderId) {
      this.votes = this.votes.filter(
        (vote) => vote.parentCardId !== removed.id,
      );
      return;
    }

    for (const card of followers) {
      card.parentCardId = card.id === leaderId ? null : leaderId;
    }
    for (const item of [...this.votes, ...this.tasks]) {
      if (item.parentCardId === removed.id) item.parentCardId = leaderId;
    }
    if (this.discussionCardId === removed.id) this.discussionCardId = leaderId;
  }

  private clearUsersReady() {
    for (const [, user] of this.connectedUsers) {
      user.isReady = false;
    }
  }

  private initDiscussionCard() {
    const sortedCards = this.cards
      .filter((c) => c.parentCardId === null)
      .map((parent) => {
        const groupCards = [
          parent,
          ...this.cards.filter((c) => c.parentCardId === parent.id),
        ];
        const count = groupCards
          .map((c) => this.votes.filter((v) => v.parentCardId === c.id).length)
          .reduce((a, c) => a + c, 0);

        return {
          parentCardId: parent.id,
          cards: groupCards,
          votes: count,
        };
      })
      .sort((a, b) => b.votes - a.votes);

    this.discussionCardId = sortedCards[0]?.parentCardId ?? null;
  }

  drawMachine() {
    if (this.userIdsQueue.size === 0) {
      this.userIdsQueue = new Set<string>(
        this.getUsers()
          .filter((user) => {
            // return only user who have at least one card
            return this.cards.find((card) => card.authorId === user.userId);
          })
          .map((user) => user.userId),
      );
    }

    const userIdsArray = Array.from(this.userIdsQueue);
    const randomUserId =
      userIdsArray[Math.floor(Math.random() * userIdsArray.length)];

    this.highlightedUserId = randomUserId;
    this.userIdsQueue.delete(randomUserId);
  }

  setSlotMachineVisibility(isVisible: boolean) {
    this.slotMachineVisible = isVisible;
  }
}
