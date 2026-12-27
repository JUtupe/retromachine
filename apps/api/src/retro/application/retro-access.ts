import { canReactDuring } from "shared/model/retro/reactions";
import type { User } from "shared/model/retro/retroRoom.interface";
import type { RoomState } from "shared/model/retro/stages";
import type { RetroRoom } from "../domain/model/retroRoom.object";

export interface CommandContext {
  room: RetroRoom;
  /** Who sent the command. */
  user: User;
}

/** Who may use a command, and when. */
export type Access = (context: CommandContext) => boolean;

export const anyone: Access = () => true;

export const facilitator: Access = ({ user }) =>
  user.role === "ADMIN" || user.role === "OWNER";

/** Only in one stage of the retro. */
export const during =
  (stage: RoomState, access: Access): Access =>
  (context) =>
    context.room.roomState === stage && access(context);

/** Everyone, in the stages in which the team talks. */
export const reacting: Access = ({ room }) => canReactDuring(room.roomState);
