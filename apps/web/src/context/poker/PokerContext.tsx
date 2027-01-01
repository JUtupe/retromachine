import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PokerCommands } from "shared/model/poker/poker.commands";
import type {
  ActivePokerUser,
  PokerEvents,
  PokerSyncEvent,
} from "shared/model/poker/poker.events";
import type {
  PokerCard,
  PokerDeck,
  PokerDeckId,
} from "shared/model/poker/poker.types";
import { trackEvent } from "@/analytics/analytics";
import { getPokerDeckKind } from "@/analytics/events";
import { type AppSocket, connectSocket } from "@/api/socket";
import readySingleSound from "@/assets/sounds/ready-single.wav";
import {
  INITIAL_POKER_DECK,
  PokerContext,
  type PokerContextValue,
} from "@/context/poker/PokerContext.context";
import { useUser } from "@/context/user/UserContext.hook";
import { useAudio } from "@/hooks/useAudio";
import { useAuthToken } from "@/hooks/useAuthToken";

type PokerContextParams = {
  teamId: string;
};

export const PokerContextProvider: React.FC<
  React.PropsWithChildren<PokerContextParams>
> = ({ children, teamId }) => {
  const { user } = useUser();
  const { playAudio } = useAudio();
  const playAudioRef = useRef(playAudio);
  useEffect(() => {
    playAudioRef.current = playAudio;
  }, [playAudio]);
  const socket = useRef<AppSocket<PokerEvents, PokerCommands>>(undefined);
  const [deck, setDeck] = useState<PokerDeck>(INITIAL_POKER_DECK);
  const [cardsRevealed, setCardsRevealed] = useState(false);
  const [selectedCard, setSelectedCard] = useState<PokerCard>();
  const [activeUsers, setActiveUsers] = useState<ActivePokerUser[]>([]);
  const authToken = useAuthToken();

  useEffect(() => {
    const createdSocket = connectSocket<PokerEvents, PokerCommands>(
      "poker",
      { team_id: teamId },
      authToken,
    );
    socket.current = createdSocket;

    let hasSynced = false;
    const playersWithSelection = new Set<string>();
    const handleTableCleared = () => {
      playersWithSelection.clear();
    };

    const handlePokerSync = (event: PokerSyncEvent) => {
      let shouldPlaySound = false;
      for (const activeUser of event.users) {
        if (!activeUser.hasSelectedCard) continue;
        if (!playersWithSelection.has(activeUser.userId)) {
          playersWithSelection.add(activeUser.userId);
          shouldPlaySound = hasSynced;
        }
      }
      hasSynced = true;
      if (shouldPlaySound) {
        const everyoneSelected = event.users.every(
          (activeUser) => activeUser.hasSelectedCard,
        );
        const playReadinessSound = async () => {
          const repetitions = everyoneSelected ? 3 : 1;
          for (let index = 0; index < repetitions; index++) {
            if (index > 0) {
              await new Promise((resolve) => setTimeout(resolve, 100));
            }
            await playAudioRef.current(readySingleSound);
          }
        };
        void playReadinessSound().catch(() => {
          // Browsers can block audio until the user interacts with the page.
        });
      }
      setDeck(event.deck);
      setCardsRevealed(event.cardsRevealed);
      setActiveUsers(event.users);
      setSelectedCard(
        event.users.find((activeUser) => activeUser.userId === user?.id)
          ?.selectedCard ?? undefined,
      );
    };

    createdSocket.on("event_poker_sync", handlePokerSync);
    createdSocket.on("event_poker_table_cleared", handleTableCleared);

    return () => {
      createdSocket.off();
      createdSocket.disconnect();
    };
  }, [teamId, authToken, user?.id]);

  const selectDeck = useCallback((nextDeckId: PokerDeckId) => {
    socket.current?.emit("command_select_deck", { deckId: nextDeckId });
  }, []);

  const selectCard = useCallback((card: PokerCard | null) => {
    socket.current?.emit("command_select_card", { card });
  }, []);

  const revealCards = useCallback(() => {
    socket.current?.emit("command_reveal_cards", {});
    // The cards can be revealed again in the same round.
    if (cardsRevealed) return;
    trackEvent("poker_revealed", {
      deck: getPokerDeckKind(deck.id),
      participants: activeUsers.length,
    });
  }, [cardsRevealed, deck.id, activeUsers.length]);

  const clearTable = useCallback(() => {
    socket.current?.emit("command_clear_table", {});
  }, []);

  const contextValue = useMemo<PokerContextValue>(
    () => ({
      teamId,
      deck,
      cardsRevealed,
      selectedCard,
      activeUsers,
      selectDeck,
      selectCard,
      revealCards,
      clearTable,
    }),
    [
      activeUsers,
      cardsRevealed,
      clearTable,
      deck,
      revealCards,
      selectCard,
      selectDeck,
      selectedCard,
      teamId,
    ],
  );

  return (
    <PokerContext.Provider value={contextValue}>
      {children}
    </PokerContext.Provider>
  );
};
