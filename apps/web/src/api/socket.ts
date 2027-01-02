import type {
  CommandHandlers,
  MessageHandlers,
  SocketErrorEvent,
} from "shared/model/socket";
import io, { type Socket } from "socket.io-client";
import { i18n } from "@/i18n";
import { showError } from "@/lib/showError";

/** A socket that receives `Events` and sends `Commands`. */
export type AppSocket<Events, Commands> = Socket<
  MessageHandlers<Events>,
  CommandHandlers<Commands>
>;

/** Connects to a gateway; the caller disconnects the socket when it is done. */
export const connectSocket = <Events, Commands>(
  namespace: "retro" | "board" | "poker",
  query: Record<string, string>,
  authToken: string | null,
): AppSocket<Events, Commands> => {
  const socket: Socket = io(
    `${process.env.RETRO_WEB_SOCKET_URL}/${namespace}`,
    {
      query,
      extraHeaders: authToken ? { Authorization: authToken } : undefined,
      // Otherwise it shares the connection of a namespace opened before, along
      // with the team and the access token from that time.
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: Number.POSITIVE_INFINITY,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
      randomizationFactor: 0.5,
    },
  );
  socket.on("error", (error: SocketErrorEvent) => {
    console.error(error);
    showError("socket", i18n.t("common:error"));
  });
  return socket;
};
