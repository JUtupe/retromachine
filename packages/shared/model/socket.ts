import type { ErrorTypes } from "./retro/ErrorTypes";

/**
 * Socket.IO's types for a map of messages and their payloads. A message with
 * the payload `void` is sent alone.
 */
export type MessageHandlers<Messages> = {
  [Name in keyof Messages]: Messages[Name] extends void
    ? () => void
    : (payload: Messages[Name]) => void;
};

export interface SocketErrorEvent {
  type: ErrorTypes;
  message: string;
}
