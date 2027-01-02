import type { UserRole } from "../user/user.role";

export interface Card {
  id: string;
  text: string;
  authorId: string;
  columnId: string;
  parentCardId: string | null;
}

/** Cards of one column that look alike and wait for the team to join them. */
export interface CardSuggestion {
  id: string;
  /** At least two cards without a topic. The first one will lead the topic. */
  cardIds: string[];
}

export interface User {
  userId: string;
  avatar_link: string;
  role: UserRole;
  isReady: boolean;
  isCreatingTask: boolean;
  writingInColumns: Set<string>;
}

export interface RetroColumn {
  id: string;
  name: string;
  description: string;
  teamCardsAmount: number;
  isWriting: boolean;
}

export interface Vote {
  parentCardId: string;
  voterId: string;
}

export interface RetroTask {
  id: string;
  ownerId: string | null;
  description: string;
  /** The topic discussed when the task was added. */
  parentCardId: string | null;
}
