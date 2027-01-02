import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router";
import type { Reaction } from "shared/model/retro/reactions";
import type {
  RetroCommands,
  WarmupProgressCommand,
} from "shared/model/retro/retro.commands";
import type { RetroEvents, RoomState } from "shared/model/retro/retro.events";
import type {
  Card,
  RetroColumn,
  RetroTask,
  User,
  Vote,
} from "shared/model/retro/retroRoom.interface";
import { getNextStage, getPreviousStage } from "shared/model/retro/stages";
import { getTopics, rankTopics } from "shared/model/retro/topics";
import type { UserResponse } from "shared/model/user/user.response";
import type { WarmupGameId, WarmupState } from "shared/model/warmup/warmup";
import { toast } from "sonner";
import { trackEvent } from "@/analytics/analytics";
import type { AnalyticsEvents } from "@/analytics/events";
import { type AppSocket, connectSocket } from "@/api/socket";
import { UserService } from "@/api/User.service";
import type { CardMoveAction } from "@/components/molecules/dragndrop/dragndrop";
import { SLOT_MACHINE_ANIMATION_DURATION } from "@/components/organisms/slot_machine/SlotMachine";
import {
  type ReactionsListener,
  RetroContext,
  type RetroContextValue,
  type SlotMachineDrawnListener,
  type WarmupProgressListener,
} from "@/context/retro/RetroContext.context";
import { useSuggestions } from "@/context/retro/useSuggestions";
import { useUser } from "@/context/user/UserContext.hook";
import { useAuthToken } from "@/hooks/useAuthToken";
import { i18n } from "@/i18n";
import { uuidv4 } from "@/lib/uuid";
import { usePreferencesStore } from "@/store/usePreferencesStore";

interface RetroContextParams {
  retroId: string;
}

export const RetroContextProvider: React.FC<
  React.PropsWithChildren<RetroContextParams>
> = ({ children, retroId }) => {
  const { user } = useUser();
  const authToken = useAuthToken();
  const navigate = useNavigate();

  const timeOffset = useRef<number>(0);
  const socket = useRef<AppSocket<RetroEvents, RetroCommands>>(undefined);
  /** Counted when I end the retro, and sent once it has really ended. */
  const endedRetro = useRef<AnalyticsEvents["retro_ended"] | null>(null);
  const joinedRetroId = useRef<string | null>(null);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [columns, setColumns] = useState<RetroColumn[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [teamUsers, setTeamUsers] = useState<UserResponse[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [roomState, setRoomState] = useState<RoomState>("reflection");
  const [timerEnds, setTimerEnds] = useState<number | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [usersReady, setUsersReady] = useState<number>(0);
  const readyPercentage = (usersReady / users.length) * 100;

  const slotMachineDrawnListeners = useRef<SlotMachineDrawnListener[]>([]);
  const [isSlotMachineVisible, setIsSlotMachineVisible] =
    useState<boolean>(false);
  const [highlightedUserId, setHighlightedUserId] = useState<string | null>(
    null,
  );

  const {
    suggestions,
    suggestionReveal,
    markedCardIds,
    receiveSuggestions,
    skipReveal,
  } = useSuggestions();
  const [isSuggesting, setIsSuggesting] = useState(false);

  const [votes, setVotes] = useState<Vote[]>([]);
  const [maxVotes, setMaxVotes] = useState<number>(0);

  const [discussionCardId, setDiscussionCardId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<RetroTask[]>([]);
  const [warmup, setWarmup] = useState<WarmupState | null>(null);
  const warmupProgressListeners = useRef(new Set<WarmupProgressListener>());
  const reactionsListeners = useRef(new Set<ReactionsListener>());
  const [autoReadyDraw, setAutoReadyDraw] = useState(0);

  const setReady = useCallback((ready: boolean) => {
    socket.current?.emit("command_ready", {
      readyState: ready,
    });
    setIsReady(ready);
  }, []);

  const handleTimerChanged = useCallback(
    (time: number | null, serverOffset: number) => {
      const timerEnds = time ? time - serverOffset : null;
      const roundedTime = timerEnds ? Math.round(timerEnds / 100) * 100 : null;

      setTimerEnds(roundedTime);
    },
    [],
  );

  const fetchTeamUsers = useCallback(async (teamId: string) => {
    const users = await UserService.getUsersByTeamId(teamId);
    setTeamUsers(users);
  }, []);

  useEffect(() => {
    const createdSocket = connectSocket<RetroEvents, RetroCommands>(
      "retro",
      { retro_id: retroId },
      authToken,
    );
    socket.current = createdSocket;
    let roomTeamId: string | null = null;

    createdSocket.on("event_room_sync", (roomData) => {
      roomTeamId = roomData.teamId;
      setRoomState(roomData.roomState);
      setTeamId(roomData.teamId);
      setColumns(roomData.retroColumns);
      setCards(roomData.cards);
      setUsersReady(roomData.usersReady);
      setVotes(roomData.votes);
      setMaxVotes(roomData.maxVotes);
      setIsReady(
        roomData.users.find((u) => u.userId === user?.id)?.isReady || false,
      );
      setIsSlotMachineVisible(roomData.slotMachineVisible);
      setHighlightedUserId(roomData.highlightedUserId);
      receiveSuggestions(roomData.suggestions);
      setIsSuggesting(roomData.isSuggesting);
      setUsers(roomData.users);
      setTasks(roomData.tasks);
      setDiscussionCardId(roomData.discussionCardId);
      setWarmup(roomData.warmup);

      const serverTimeOffset = roomData.serverTime - Date.now();
      timeOffset.current = serverTimeOffset;
      handleTimerChanged(roomData.timerEnds, serverTimeOffset);

      // Every change in the room and every reconnection comes here too.
      if (joinedRetroId.current !== retroId) {
        joinedRetroId.current = retroId;
        trackEvent("retro_joined", { stage: roomData.roomState });
      }
    });

    createdSocket.on("event_team_users_change", () => {
      if (roomTeamId) fetchTeamUsers(roomTeamId);
    });

    createdSocket.on("event_timer_change", (e) => {
      handleTimerChanged(e.timerEnds, timeOffset.current ?? 0);
    });

    createdSocket.on("event_warmup_progress", (event) => {
      for (const listener of warmupProgressListeners.current) listener(event);
    });

    createdSocket.on("event_reactions", (event) => {
      for (const listener of reactionsListeners.current) listener(event);
    });

    createdSocket.on("event_column_name_changed", ({ columnId, name }) => {
      setColumns((current) =>
        current.map((column) =>
          column.id === columnId ? { ...column, name } : column,
        ),
      );
    });

    createdSocket.on(
      "event_column_description_changed",
      ({ columnId, description }) => {
        setColumns((current) =>
          current.map((column) =>
            column.id === columnId ? { ...column, description } : column,
          ),
        );
      },
    );

    createdSocket.on("event_columns_reordered", ({ columnIds }) => {
      setColumns((current) => {
        if (
          columnIds.length !== current.length ||
          columnIds.some((id) => !current.some((column) => column.id === id))
        ) {
          return current;
        }
        return columnIds.flatMap((id) => {
          const column = current.find((item) => item.id === id);
          return column ? [column] : [];
        });
      });
    });

    createdSocket.on("event_slot_machine_drawn", (event) => {
      setHighlightedUserId(event.highlightedUserId);

      if (event.highlightedUserId === user?.id) {
        const { autoReadyAfterDraw } = usePreferencesStore.getState();
        if (autoReadyAfterDraw) {
          setAutoReadyDraw((draw) => draw + 1);
        }
      }

      for (const listener of slotMachineDrawnListeners.current) {
        listener({
          highlightedUserId: event.highlightedUserId,
          actorId: event.actorId,
        });
      }
    });

    createdSocket.on("event_no_suggestions", () => {
      toast.info(i18n.t("retro:group.suggestions.none"));
    });

    createdSocket.on("event_close_room", () => {
      // Everyone in the room gets this event; count the retro only once.
      if (endedRetro.current) trackEvent("retro_ended", endedRetro.current);
      endedRetro.current = null;
      navigate(`/retro/${retroId}/summary`);
    });

    return () => {
      createdSocket.off();
      createdSocket.disconnect();
    };
  }, [
    retroId,
    user?.id,
    navigate,
    handleTimerChanged,
    fetchTeamUsers,
    receiveSuggestions,
    authToken,
  ]);

  useEffect(() => {
    if (autoReadyDraw === 0) return;
    const timeout = setTimeout(() => {
      setReady(true);
    }, SLOT_MACHINE_ANIMATION_DURATION);
    return () => clearTimeout(timeout);
  }, [autoReadyDraw, setReady]);

  useEffect(() => {
    if (!teamId) return;

    fetchTeamUsers(teamId);
  }, [teamId, fetchTeamUsers]);

  // common

  const setTimer = useCallback((time: number | null) => {
    setTimerEnds(time);
    socket.current?.emit("command_timer_change", {
      timestamp: time ? time + (timeOffset.current ?? 0) : null,
    });
  }, []);

  /** Discusses the next or the previous topic; false when there is none. */
  const changeTopic = useCallback(
    (step: 1 | -1) => {
      const topics = rankTopics(getTopics(cards, votes));
      const index = topics.findIndex((topic) => topic.id === discussionCardId);
      const topic = topics[index + step];
      if (!topic) return false;

      socket.current?.emit("command_change_discussion_card", {
        cardId: topic.id,
      });
      return true;
    },
    [cards, votes, discussionCardId],
  );

  const goToStage = useCallback((stage: RoomState | null) => {
    if (!stage) return;
    socket.current?.emit("command_room_state", { roomState: stage });
    trackEvent("retro_stage_changed", { stage });
  }, []);

  const nextRoomState = useCallback(() => {
    if (roomState === "discuss") changeTopic(1);
    else goToStage(getNextStage(roomState));
  }, [roomState, changeTopic, goToStage]);

  const prevRoomState = useCallback(() => {
    if (roomState === "discuss" && changeTopic(-1)) return;
    goToStage(getPreviousStage(roomState, !!warmup));
  }, [roomState, warmup, changeTopic, goToStage]);

  // During reflection `cards` are only my own; the columns count them all.
  const teamCardsCount = columns.reduce(
    (count, column) => count + column.teamCardsAmount,
    0,
  );
  const endRetro = useCallback(() => {
    endedRetro.current = {
      participants: users.length,
      cards: teamCardsCount,
      action_points: tasks.length,
    };
    socket.current?.emit("command_close_room", {});
  }, [users.length, teamCardsCount, tasks.length]);

  const startWarmupDraw = useCallback(() => {
    socket.current?.emit("command_start_warmup_draw", {});
  }, []);

  const startWarmupGame = useCallback(() => {
    socket.current?.emit("command_start_warmup_game", {});
    if (warmup?.gameId) trackEvent("warmup_played", { game: warmup.gameId });
  }, [warmup?.gameId]);

  const toggleWarmupSkip = useCallback((gameId: WarmupGameId) => {
    socket.current?.emit("command_toggle_warmup_skip", { gameId });
  }, []);

  const sendWarmupProgress = useCallback((command: WarmupProgressCommand) => {
    socket.current?.emit("command_warmup_progress", command);
  }, []);

  const subscribeToWarmupProgress = useCallback(
    (listener: WarmupProgressListener) => {
      const listeners = warmupProgressListeners.current;
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    [],
  );

  const getServerTime = useCallback(() => Date.now() + timeOffset.current, []);

  const sendReaction = useCallback((reaction: Reaction) => {
    socket.current?.emit("command_react", { reaction });
  }, []);

  const subscribeToReactions = useCallback((listener: ReactionsListener) => {
    const listeners = reactionsListeners.current;
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  // reflection
  const setWriting = useCallback((value: boolean, columnId: string) => {
    socket.current?.emit("command_write_state", {
      columnId: columnId,
      writeState: value,
    });
  }, []);

  const createCard = useCallback(
    (text: string, columnId: string) => {
      socket.current?.emit("command_create_card", {
        id: uuidv4(),
        text: text,
        columnId: columnId,
      });
      setWriting(false, columnId);
    },
    [setWriting],
  );

  const updateCard = useCallback((cardId: string, text: string) => {
    socket.current?.emit("command_update_card", {
      cardId: cardId,
      text: text,
    });
  }, []);

  const deleteCard = useCallback((cardId: string) => {
    socket.current?.emit("command_delete_card", {
      cardId: cardId,
    });
  }, []);

  const changeColumnName = useCallback((columnId: string, name: string) => {
    socket.current?.emit("command_change_column_name", { columnId, name });
  }, []);

  const changeColumnDescription = useCallback(
    (columnId: string, description: string) => {
      socket.current?.emit("command_change_column_description", {
        columnId,
        description,
      });
    },
    [],
  );

  const reorderColumns = useCallback(
    (fromColumnId: string, toColumnId: string) => {
      socket.current?.emit("command_reorder_columns", {
        fromColumnId,
        toColumnId,
      });
    },
    [],
  );

  // group
  const drawMachine = useCallback(() => {
    socket.current?.emit("command_draw_slot_machine", {});
    trackEvent("slot_machine_drawn", { placement: "retro" });
  }, []);

  const setSlotMachineVisible = useCallback((visible: boolean) => {
    socket.current?.emit("command_change_slot_machine_visibility", {
      isVisible: visible,
    });
  }, []);

  const addDrawSlotMachineListener = useCallback(
    (listener: SlotMachineDrawnListener) => {
      slotMachineDrawnListeners.current.push(listener);
    },
    [],
  );

  const removeDrawSlotMachineListener = useCallback(
    (listener: SlotMachineDrawnListener) => {
      slotMachineDrawnListeners.current =
        slotMachineDrawnListeners.current.filter((l) => l !== listener);
    },
    [],
  );

  const moveCard = useCallback((move: CardMoveAction) => {
    if (move.targetType === "column") {
      socket.current?.emit("command_move_card_to_column", {
        cardId: move.cardId,
        columnId: move.targetId,
      });
    } else if (move.targetType === "card") {
      socket.current?.emit("command_card_add_to_card", {
        cardId: move.cardId,
        parentCardId: move.targetId,
      });
    }
  }, []);

  const suggestGroups = useCallback(() => {
    socket.current?.emit("command_suggest_groups", {});
  }, []);

  const clearSuggestions = useCallback(() => {
    socket.current?.emit("command_clear_suggestions", {});
  }, []);

  const acceptSuggestion = useCallback((suggestionId: string) => {
    socket.current?.emit("command_accept_suggestion", { suggestionId });
  }, []);

  const rejectSuggestion = useCallback((suggestionId: string) => {
    socket.current?.emit("command_reject_suggestion", { suggestionId });
  }, []);

  const addCardToSuggestion = useCallback(
    (suggestionId: string, cardId: string) => {
      socket.current?.emit("command_add_card_to_suggestion", {
        suggestionId,
        cardId,
      });
    },
    [],
  );

  // vote
  const addVote = useCallback(
    (parentCardId: string) => {
      socket.current?.emit("command_vote_on_card", {
        parentCardId: parentCardId,
      });

      const allUserVotes = votes.filter((v) => v.voterId === user?.id);
      const isLastAvailableVote = allUserVotes.length === maxVotes - 1;

      const { autoReadyAfterVoting } = usePreferencesStore.getState();

      if (isLastAvailableVote && autoReadyAfterVoting) {
        setReady(true);
      }
    },
    [votes, user?.id, maxVotes, setReady],
  );

  const removeVote = useCallback((parentCardId: string) => {
    socket.current?.emit("command_remove_vote_on_card", {
      parentCardId: parentCardId,
    });
  }, []);

  const setMaxVotesAmount = useCallback((amount: number) => {
    socket.current?.emit("command_change_vote_amount", {
      votesAmount: amount,
    });
  }, []);

  // discuss

  const setCreatingTask = useCallback((creatingTask: boolean) => {
    socket.current?.emit("command_creating_task_state", {
      creatingTaskState: creatingTask,
    });
  }, []);

  const createTask = useCallback(
    (text: string, ownerId: string) => {
      socket.current?.emit("command_create_action_point", {
        description: text,
        ownerId: ownerId,
      });
      setCreatingTask(false);
    },
    [setCreatingTask],
  );

  const updateTask = useCallback(
    (taskId: string, userId: string | null, text: string) => {
      socket.current?.emit("command_update_action_point", {
        taskId: taskId,
        ownerId: userId,
        description: text,
      });
    },
    [],
  );

  const deleteTask = useCallback((taskId: string) => {
    socket.current?.emit("command_delete_action_point", {
      taskId: taskId,
    });
  }, []);

  const contextValue = useMemo<RetroContextValue>(
    () => ({
      retroId: retroId,
      teamId: teamId,
      columns: columns,
      cards: cards,
      teamUsers: teamUsers,
      activeUsers: users,

      roomState: roomState,
      nextRoomState: nextRoomState,
      prevRoomState: prevRoomState,
      endRetro: endRetro,

      timerEnds: timerEnds,
      setTimer: setTimer,

      ready: isReady,
      setReady: setReady,
      readyPercentage: readyPercentage,

      // reflection
      setWriting: setWriting,
      createCard: createCard,
      updateCard: updateCard,
      deleteCard: deleteCard,
      changeColumnName: changeColumnName,
      changeColumnDescription: changeColumnDescription,
      reorderColumns: reorderColumns,

      // group
      slotMachineVisible: isSlotMachineVisible,
      setSlotMachineVisible: setSlotMachineVisible,
      drawMachine: drawMachine,
      highlightedUserId: highlightedUserId,
      addDrawSlotMachineListener: addDrawSlotMachineListener,
      removeDrawSlotMachineListener: removeDrawSlotMachineListener,
      moveCard: moveCard,
      suggestions,
      suggestionReveal,
      skipReveal,
      markedCardIds,
      isSuggesting,
      suggestGroups,
      clearSuggestions,
      acceptSuggestion,
      rejectSuggestion,
      addCardToSuggestion,

      // vote
      removeVote: removeVote,
      addVote: addVote,
      votes: votes,
      maxVotes: maxVotes,
      setMaxVotesAmount: setMaxVotesAmount,

      // discuss
      discussionCardId: discussionCardId,
      setCreatingTask: setCreatingTask,
      createTask: createTask,
      updateTask: updateTask,
      deleteTask: deleteTask,
      tasks: tasks,
      warmup,
      startWarmupDraw,
      startWarmupGame,
      toggleWarmupSkip,
      sendWarmupProgress,
      subscribeToWarmupProgress,
      getServerTime,
      sendReaction,
      subscribeToReactions,
    }),
    [
      retroId,
      teamId,
      columns,
      cards,
      teamUsers,
      users,
      roomState,
      nextRoomState,
      prevRoomState,
      endRetro,
      timerEnds,
      setTimer,
      isReady,
      setReady,
      readyPercentage,
      setWriting,
      createCard,
      updateCard,
      deleteCard,
      changeColumnName,
      changeColumnDescription,
      reorderColumns,
      isSlotMachineVisible,
      setSlotMachineVisible,
      drawMachine,
      highlightedUserId,
      addDrawSlotMachineListener,
      removeDrawSlotMachineListener,
      moveCard,
      suggestions,
      suggestionReveal,
      skipReveal,
      markedCardIds,
      isSuggesting,
      suggestGroups,
      clearSuggestions,
      acceptSuggestion,
      rejectSuggestion,
      addCardToSuggestion,
      removeVote,
      addVote,
      votes,
      maxVotes,
      setMaxVotesAmount,
      discussionCardId,
      setCreatingTask,
      createTask,
      updateTask,
      deleteTask,
      tasks,
      warmup,
      startWarmupDraw,
      startWarmupGame,
      toggleWarmupSkip,
      sendWarmupProgress,
      subscribeToWarmupProgress,
      getServerTime,
      sendReaction,
      subscribeToReactions,
    ],
  );

  return (
    <RetroContext.Provider value={contextValue}>
      {children}
    </RetroContext.Provider>
  );
};
