import type React from "react";
import { createContext, useEffect, useRef, useState } from "react";
import type { BoardCommands } from "shared/model/board/board.commands";
import type {
  ActiveBoardUser,
  BoardEvents,
} from "shared/model/board/board.events";
import type { BoardResponse } from "shared/model/board/board.response";
import type { TeamResponse } from "shared/model/team/team.response";
import type { UserResponse } from "shared/model/user/user.response";
import { trackEvent } from "@/analytics/analytics";
import { BoardService } from "@/api/Board.service";
import { type AppSocket, connectSocket } from "@/api/socket";
import { TeamService } from "@/api/Team.service";
import { UserService } from "@/api/User.service";
import { useAuthToken } from "@/hooks/useAuthToken";

interface BoardContextParams {
  teamId: string;
}

interface BoardFilters {
  showOnlyMyTasks: boolean;
}

interface BoardContext {
  teamId: string;
  board: BoardResponse | null;
  team: TeamResponse | null;
  teamUsers: UserResponse[];
  activeUsers: ActiveBoardUser[];
  moveTask: (taskId: string, targetColumnId: string) => void;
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

export const BoardContextProvider: React.FC<
  React.PropsWithChildren<BoardContextParams>
> = ({ children, teamId }) => {
  const socket = useRef<AppSocket<BoardEvents, BoardCommands>>(undefined);
  const [board, setBoard] = useState<BoardResponse | null>(null);
  const [team, setTeam] = useState<TeamResponse | null>(null);
  const [teamUsers, setTeamUsers] = useState<UserResponse[]>([]);
  const [activeUsers, setActiveUsers] = useState<ActiveBoardUser[]>([]);
  const authToken = useAuthToken();

  const [filters, setFilters] = useState<BoardFilters>({
    showOnlyMyTasks: false,
  });

  useEffect(() => {
    BoardService.getBoard(teamId).then((board) => setBoard(board));

    TeamService.getTeamById(teamId).then((team) => setTeam(team));

    UserService.getUsersByTeamId(teamId)
      .then((users) => setTeamUsers(users))
      .catch(console.log);
  }, [teamId]);

  useEffect(() => {
    const createdSocket = connectSocket<BoardEvents, BoardCommands>(
      "board",
      { team_id: teamId },
      authToken,
    );
    socket.current = createdSocket;

    createdSocket.on("task_created_event", (event) => {
      setBoard((board) =>
        board
          ? {
              ...board,
              tasks: [
                ...board.tasks,
                {
                  id: event.taskId,
                  columnId: event.columnId,
                  ownerId: event.ownerId,
                  text: event.text,
                  createdAt: event.createdAt,
                  updatedAt: event.updatedAt,
                },
              ],
            }
          : null,
      );
    });

    createdSocket.on("task_updated_event", (event) => {
      setBoard((board) =>
        board
          ? {
              ...board,
              tasks: board.tasks.map((task) => {
                if (task.id === event.taskId) {
                  task.columnId = event.columnId;
                  task.ownerId = event.ownerId;
                  task.text = event.text;
                  task.createdAt = event.createdAt;
                  task.updatedAt = event.updatedAt;
                }

                return task;
              }),
            }
          : null,
      );
    });

    createdSocket.on("task_deleted_event", (event) => {
      setBoard((board) =>
        board
          ? {
              ...board,
              tasks: board.tasks.filter((task) => task.id !== event.taskId),
            }
          : null,
      );
    });

    createdSocket.on("event_board_sync", (event) => {
      setActiveUsers(event.users);
    });

    return () => {
      createdSocket.off();
      createdSocket.disconnect();
    };
  }, [teamId, authToken]);

  const moveTask = (taskId: string, targetColumnId: string) => {
    socket.current?.emit("command_update_task", {
      taskId: taskId,
      columnId: targetColumnId,
    });
    trackEvent("task_moved");
  };

  const createTask = (
    taskId: string,
    text: string,
    ownerId: string | null,
    columnId: string,
  ) => {
    socket.current?.emit("command_create_task", {
      taskId: taskId,
      ownerId: ownerId,
      text: text,
      columnId: columnId,
    });
    trackEvent("task_created");
  };

  const updateTask = (
    taskId: string,
    newOwnerId: string | null,
    text: string,
  ) => {
    const task = board?.tasks.find((task) => task.id === taskId);
    if (task) {
      task.ownerId = newOwnerId;
      task.text = text;
    }

    socket.current?.emit("command_update_task", {
      taskId: taskId,
      ownerId: newOwnerId,
      text: text,
    });
  };

  const deleteTask = (taskId: string) => {
    socket.current?.emit("command_delete_task", {
      taskId: taskId,
    });
  };

  return (
    <BoardContext.Provider
      value={{
        teamId: teamId,
        board: board,
        team: team,
        teamUsers: teamUsers,
        activeUsers: activeUsers,
        moveTask: moveTask,
        createTask: createTask,
        updateTask: updateTask,
        deleteTask: deleteTask,
        filters: filters,
        setFilters: setFilters,
      }}
    >
      {children}
    </BoardContext.Provider>
  );
};
