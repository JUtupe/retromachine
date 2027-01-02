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

/**
 * Like `MessageHandlers`, for messages to the API. The sender may ask to be told
 * when the message has been handled; only some handlers do it.
 */
export type CommandHandlers<Commands> = {
  [Name in keyof Commands]: Commands[Name] extends void
    ? () => void
    : (payload: Commands[Name], onHandled?: () => void) => void;
};

export interface SocketErrorEvent {
  type: ErrorTypes;
  message: string;
}
