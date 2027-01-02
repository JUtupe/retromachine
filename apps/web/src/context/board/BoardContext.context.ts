import { createContext } from "react";
import type { ActiveBoardUser } from "shared/model/board/board.events";
import type { BoardResponse } from "shared/model/board/board.response";
import type { TaskPlace } from "shared/model/task/task.order";
import type { TeamResponse } from "shared/model/team/team.response";
import type { UserResponse } from "shared/model/user/user.response";

export interface BoardFilters {
  showOnlyMyTasks: boolean;
}

interface BoardContext {
  teamId: string;
  board: BoardResponse | null;
  team: TeamResponse | null;
  teamUsers: UserResponse[];
  activeUsers: ActiveBoardUser[];
  moveTask: (taskId: string, columnId: string, place: TaskPlace) => void;
  createTask: (
    taskId: string,
    text: string,
    ownerId: string | null,
    columnId: string,
  ) => void;
  updateTask: (taskId: string, newOwnerId: string | null, text: string) => void;
  deleteTask: (taskId: string) => void;
  filters: BoardFilters;
  setFilters: (filters: BoardFilters) => void;
}

export const BoardContext = createContext<BoardContext>({
  teamId: "",
  board: null,
  team: null,
  teamUsers: [],
  activeUsers: [],
  moveTask: () => {},
  createTask: () => {},
  updateTask: () => {},
  deleteTask: () => {},
  filters: {
    showOnlyMyTasks: false,
  },
  setFilters: () => {},
});
