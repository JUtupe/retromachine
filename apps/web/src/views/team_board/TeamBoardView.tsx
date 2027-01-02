import { autoScrollForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import { PlusIcon } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import type { TaskResponse } from "shared/model/task/task.response";
import {
  Card,
  CardAuthor,
  CardContent,
} from "@/components/molecules/card/Card";
import { CardMotion } from "@/components/molecules/card_motion/CardMotion";
import { Column } from "@/components/molecules/column/Column";
import { SortableCards } from "@/components/molecules/dragndrop/SortableCards";
import { EmptyState } from "@/components/molecules/empty_state/EmptyState";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";
import Navbar from "@/components/organisms/navbar/Navbar";
import { AvatarGroup } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBoard } from "@/context/board/BoardContext.hook";
import { useUser } from "@/context/user/UserContext.hook";
import { useTeamRole } from "@/hooks/useTeamRole";
import { uuidv4 } from "@/lib/uuid";
import { TaskCard } from "@/views/team_board/TaskCard";

type NewTask = Pick<TaskResponse, "id" | "text" | "columnId" | "ownerId">;

/** Scrolls the board while a card is held near its edge. */
const scrollOnDrag = (element: HTMLElement | null) =>
  element ? autoScrollForElements({ element }) : undefined;

export const TeamBoardView: React.FC = () => {
  const { t } = useTranslation(["board", "common"]);
  const {
    board,
    teamId,
    teamUsers,
    activeUsers,
    recentMoves,
    moveTask,
    createTask,
    updateTask,
    deleteTask,
    filters,
    setFilters,
  } = useBoard();
  const [creatingTask, setCreatingTask] = useState<NewTask>();
  const { user } = useUser();
  const { isOwner } = useTeamRole(teamId);
  const navigate = useNavigate();

  if (!board || !user) {
    return (
      <div>
        <Navbar />
        {t("common:loading")}
      </div>
    );
  }

  const onEditClick = () => {
    navigate("edit");
  };

  const onCreateCardClick = (columnId: string) => {
    setCreatingTask({
      id: uuidv4(),
      text: "",
      columnId: columnId,
      ownerId: user?.id,
    });
  };

  const onSaveCreatedTask = (text: string, columnId: string) => {
    if (!creatingTask) {
      return;
    }
    const trimmedText = text.trim();

    if (trimmedText.length === 0) {
      setCreatingTask(undefined);
      return;
    }

    createTask(
      creatingTask.id,
      trimmedText,
      creatingTask.ownerId ?? null,
      columnId,
    );
    setCreatingTask(undefined);
  };

  /** The filter shows own tasks above the others, wherever they are dropped. */
  const getSection = (ownerId: string | null | undefined) =>
    filters.showOnlyMyTasks && ownerId !== user.id ? 1 : 0;

  return (
    <>
      <Navbar
        topContent={
          <>
            <div className={"flex flex-row items-center gap-4"}>
              <label
                htmlFor="only-mine-switch"
                className={
                  "flex h-9 cursor-pointer flex-row items-center gap-2 rounded-full border border-border bg-card px-3 text-card-foreground"
                }
              >
                <span className={"text-sm"}>{t("onlyMyTasks")}</span>

                <Switch
                  id="only-mine-switch"
                  data-testid="only-mine-switch"
                  checked={filters.showOnlyMyTasks}
                  onCheckedChange={() => {
                    setFilters({
                      ...filters,
                      showOnlyMyTasks: !filters.showOnlyMyTasks,
                    });
                  }}
                />
              </label>

              {isOwner && (
                <Button
                  size={"sm"}
                  onClick={onEditClick}
                  data-testid="edit-board"
                >
                  {t("common:edit")}
                </Button>
              )}
            </div>

            <AvatarGroup className="pt-2">
              {teamUsers
                .filter((teamUser) => teamUser.id !== user.id)
                .map((teamUser) => {
                  const activeUser = activeUsers.find(
                    (user) => user.userId === teamUser.id,
                  );

                  if (!activeUser) return null;

                  return (
                    <Tooltip key={activeUser.userId}>
                      <TooltipTrigger
                        render={
                          <UserAvatar
                            avatarUrl={activeUser.avatar_link}
                            name={teamUser.nick}
                          />
                        }
                      />
                      <TooltipContent>{teamUser.nick}</TooltipContent>
                    </Tooltip>
                  );
                })}
            </AvatarGroup>
          </>
        }
      />

      <CardMotion moves={recentMoves} teamUsers={teamUsers}>
        <div
          ref={scrollOnDrag}
          className={
            "grid grid-flow-col [grid-auto-columns:minmax(300px,1fr)] h-full scrollbar"
          }
        >
          {[...(board.columns ?? [])]
            .sort((a, b) => a.order - b.order)
            .map((column, columnIndex) => (
              <Column
                key={column.id}
                columnData={{
                  name: column.name,
                  description: null,
                }}
                headerRight={
                  <Button
                    size={"icon"}
                    aria-label={t("addTask")}
                    data-testid="board-add-task"
                    onClick={() => onCreateCardClick(column.id)}
                  >
                    <PlusIcon className={"size-4"} />
                  </Button>
                }
              >
                <SortableCards
                  getSection={(cardId) =>
                    getSection(
                      board.tasks.find(({ id }) => id === cardId)?.ownerId,
                    )
                  }
                  onCardDropped={({ cardId, previousId, nextId }) =>
                    moveTask(cardId, column.id, {
                      previousTaskId: previousId,
                      nextTaskId: nextId,
                    })
                  }
                >
                  {columnIndex === 0 &&
                    board.tasks.length === 0 &&
                    !creatingTask && (
                      <EmptyState
                        data-testid="board-empty"
                        className={"max-w-none p-4 shadow-none"}
                        illustration={"cassette"}
                        title={t("emptyTitle")}
                        description={t("emptyDescription")}
                        action={
                          <Button onClick={() => onCreateCardClick(column.id)}>
                            <PlusIcon />
                            {t("addTask")}
                          </Button>
                        }
                      />
                    )}

                  {creatingTask &&
                    creatingTask?.columnId === column.id &&
                    (() => {
                      const author = teamUsers.find(
                        (user) => user.id === creatingTask.ownerId,
                      );

                      return (
                        <Card id={creatingTask.id}>
                          <CardContent
                            text={creatingTask.text}
                            editable
                            autoFocus
                            onSave={(text) =>
                              onSaveCreatedTask(text, column.id)
                            }
                          />
                          <CardAuthor
                            author={
                              author && creatingTask.ownerId
                                ? {
                                    avatar: author.avatar_link,
                                    name: author.nick,
                                    id: creatingTask.ownerId,
                                  }
                                : undefined
                            }
                          />
                        </Card>
                      );
                    })()}

                  {board.tasks
                    .filter((task) => task.columnId === column.id)
                    .sort(
                      (a, b) => getSection(a.ownerId) - getSection(b.ownerId),
                    )
                    .map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        columnId={column.id}
                        teamUsers={teamUsers}
                        dimmed={
                          filters.showOnlyMyTasks && task.ownerId !== user.id
                        }
                        onUpdate={(ownerId, text) =>
                          updateTask(task.id, ownerId, text)
                        }
                        onDelete={() => deleteTask(task.id)}
                      />
                    ))}
                </SortableCards>
              </Column>
            ))}
        </div>
      </CardMotion>
    </>
  );
};
