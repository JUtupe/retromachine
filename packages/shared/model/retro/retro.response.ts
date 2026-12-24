export interface RetroStats {
  /** All cards written during reflection. */
  cards: number;
  /** Topics after grouping (cards without a parent). */
  topics: number;
  votes: number;
  /** People who wrote at least one card. */
  authors: number;
}

export interface RetroResponse {
  id: string;
  team_id: string;
  date: Date;
  is_running: boolean;
  /** Counts from the saved room; null when the room state is missing. */
  stats: RetroStats | null;
}

/** Nick and avatar as of the retro; null when the account is gone. */
export interface RetroPerson {
  id: string;
  nick: string | null;
  avatar_link: string | null;
}

export interface RetroAttendance {
  people: RetroPerson[];
  /** False when the retro had already started before attendance was saved. */
  isComplete: boolean;
}

export interface RetroArchiveTopic {
  /** Id of the leading card. */
  id: string;
  votes: number;
  /** The leading card first, then the cards grouped under it. */
  cards: { id: string; text: string; author: RetroPerson }[];
}

export interface RetroArchiveColumn {
  id: string;
  /** Null for topics whose column is missing from the saved room. */
  name: string | null;
  description: string | null;
  topics: RetroArchiveTopic[];
}

export interface RetroArchiveActionPoint {
  id: string;
  text: string;
  owner: RetroPerson | null;
}

/** What is left of a finished retro. */
export type RetroArchive =
  | {
      /** The room as it was when the retro ended; the board cannot change it. */
      source: "snapshot";
      /** Null when nobody saved who was there. */
      attendance: RetroAttendance | null;
      columns: RetroArchiveColumn[];
      actionPoints: RetroArchiveActionPoint[];
    }
  | {
      /** The room was never saved: only its tasks still on the board today. */
      source: "board";
      actionPoints: RetroArchiveActionPoint[];
    };

export interface RetroDetailsResponse extends RetroResponse {
  /** Null while the retro is running. */
  archive: RetroArchive | null;
}
