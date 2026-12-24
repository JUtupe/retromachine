import type {
  RetroArchive,
  RetroArchiveActionPoint,
  RetroArchiveColumn,
  RetroPerson,
} from "shared/model/retro/retro.response";
import type { RetroRoomSnapshot } from "./model/retroRoom.object";

/** The part of a saved room the archive is built from. */
export type SavedRoom = Pick<
  RetroRoomSnapshot,
  "retroColumns" | "cards" | "votes" | "tasks" | "attendance"
> & { people: RetroPerson[] };

type GroupableCard = { id: string; parentCardId?: string | null };
type SavedTask = { id: string; description: string; owner_id: string | null };

const listOf = <T>(value: T[] | undefined): T[] =>
  Array.isArray(value) ? value : [];

/** Reads `Retrospective.room_state`; null when it holds no saved room. */
export const readSavedRoom = (roomState: unknown): SavedRoom | null => {
  if (!roomState || typeof roomState !== "object") return null;

  const state = roomState as Partial<RetroRoomSnapshot>;
  if (!Array.isArray(state.cards)) return null;

  return {
    retroColumns: listOf(state.retroColumns),
    cards: state.cards,
    votes: listOf(state.votes),
    tasks: listOf(state.tasks),
    attendance: state.attendance,
    people: listOf(state.people),
  };
};

/**
 * Cards by topic, the leading card first. A card whose parent is gone (deleted
 * card, removed author) stands on its own, so no card is ever dropped.
 */
export const groupTopics = <T extends GroupableCard>(cards: T[]): T[][] => {
  const leadingIds = new Set(
    cards.filter((card) => !card.parentCardId).map((card) => card.id),
  );
  const isLeading = (card: T) =>
    !card.parentCardId || !leadingIds.has(card.parentCardId);

  return cards
    .filter(isLeading)
    .map((leading) => [
      leading,
      ...cards.filter(
        (card) => !isLeading(card) && card.parentCardId === leading.id,
      ),
    ]);
};

/** Everyone the archive has to name: participants, authors and task owners. */
export const getPeopleIds = (
  room: Pick<SavedRoom, "cards" | "tasks" | "attendance">,
): string[] =>
  Array.from(
    new Set([
      ...(room.attendance?.userIds ?? []),
      ...room.cards.flatMap((card) => card.authorId ?? []),
      ...room.tasks.flatMap((task) => task.owner_id ?? []),
    ]),
  );

const personFinder = (people: RetroPerson[]) => {
  const peopleById = new Map(people.map((person) => [person.id, person]));

  return (id: string): RetroPerson => {
    const person = peopleById.get(id);
    return {
      id,
      nick: person?.nick ?? null,
      avatar_link: person?.avatar_link ?? null,
    };
  };
};

export const toArchiveActionPoints = (
  tasks: SavedTask[],
  people: RetroPerson[],
): RetroArchiveActionPoint[] => {
  const findPerson = personFinder(people);

  return tasks.map((task) => ({
    id: task.id,
    text: task.description,
    owner: task.owner_id ? findPerson(task.owner_id) : null,
  }));
};

const toArchiveColumns = (
  room: SavedRoom,
  people: RetroPerson[],
): RetroArchiveColumn[] => {
  const findPerson = personFinder(people);
  const topics = groupTopics(room.cards).map((cards) => ({
    columnId: cards[0].columnId,
    topic: {
      id: cards[0].id,
      // Only the count leaves the server, never who voted for what.
      votes: room.votes.filter((vote) =>
        cards.some((card) => card.id === vote.parentCardId),
      ).length,
      cards: cards.map((card) => ({
        id: card.id,
        text: card.text,
        author: findPerson(card.authorId),
      })),
    },
  }));
  const columnIds = new Set(room.retroColumns.map((column) => column.id));
  const strayTopics = topics.filter(({ columnId }) => !columnIds.has(columnId));

  return [
    ...room.retroColumns.map((column) => ({
      id: column.id,
      name: column.name,
      description: column.description ?? null,
      topics: topics
        .filter(({ columnId }) => columnId === column.id)
        .map(({ topic }) => topic),
    })),
    ...(strayTopics.length > 0
      ? [
          {
            id: "stray",
            name: null,
            description: null,
            topics: strayTopics.map(({ topic }) => topic),
          },
        ]
      : []),
  ];
};

export const toRetroArchive = (
  room: SavedRoom,
  people: RetroPerson[],
): RetroArchive => ({
  source: "snapshot",
  attendance: room.attendance
    ? {
        people: room.attendance.userIds.map(personFinder(people)),
        isComplete: room.attendance.isComplete,
      }
    : null,
  columns: toArchiveColumns(room, people),
  actionPoints: toArchiveActionPoints(room.tasks, people),
});
