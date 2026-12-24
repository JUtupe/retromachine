import { ErrorTypes } from "shared/model/retro/ErrorTypes";
import type { SocketErrorEvent } from "shared/model/socket";
import type { Socket } from "socket.io";
import type { PrismaService } from "../../prisma/prisma.service";

/** A task belongs to a member of its team or to nobody. */
export const canOwnTask = async (
  prisma: PrismaService,
  teamId: string,
  ownerId: unknown,
): Promise<boolean> => {
  if (ownerId === null) return true;
  if (typeof ownerId !== "string" || ownerId.trim().length === 0) return false;
  try {
    const member = await prisma.teamUsers.findFirst({
      where: { team_id: teamId, user_id: ownerId },
      select: { user_id: true },
    });
    return !!member;
  } catch {
    return false;
  }
};

/** The same answer for every reason, so it does not say which tasks exist. */
export const rejectTaskCommand = (client: Socket) => {
  const event: SocketErrorEvent = {
    type: ErrorTypes.Unauthorized,
    message: "Task command rejected",
  };
  client.emit("error", event);
};
