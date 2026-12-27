import { combine } from "@atlaskit/pragmatic-drag-and-drop/combine";
import { dropTargetForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { FlagIcon } from "lucide-react";
import React, { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { getPreviousStage } from "shared/model/retro/stages";
import { getTopics, rankTopics } from "shared/model/retro/topics";
import invariant from "tiny-invariant";
import SlotMachineIcon from "@/assets/icons/slot-machine-icon.svg";
import { isCard } from "@/components/molecules/dragndrop/dragndrop";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useConfirm } from "@/context/confirm/ConfirmContext.hook";
import { useRetro } from "@/context/retro/RetroContext.hook";
import { useUser } from "@/context/user/UserContext.hook";
import { useTeamRole } from "@/hooks/useTeamRole";
import { useReflectionCardStore } from "@/store/useReflectionCardStore";
import { useReactions } from "@/views/retro_active/components/reactions/ReactionsContext.hook";
import {
  ReactionWheel,
  ReactionWheelToggle,
} from "@/views/retro_active/components/reactions/ReactionWheel";
import { reactionFloorProps } from "@/views/retro_active/components/reactions/targets";
import { useReactionWheel } from "@/views/retro_active/components/reactions/useReactionWheel";
import { StageHelp } from "@/views/retro_active/components/stage_dial/StageHelp";
import { ReflectionCardsShelf } from "@/views/retro_active/components/toolbox/ReflectionCardsShelf";
import { ToolboxSlotMachine } from "@/views/retro_active/components/toolbox/ToolboxSlotMachine";
import {
  ToolboxNavigation,
  ToolboxReadyControl,
  ToolboxSecondaryAction,
} from "./ToolboxControls";

const TOOLBAR_SLOT = {
  leading: 0,
  roomAction: 1,
  secondaryAction: 2,
  ready: 3,
  summary: 4,
  navigation: 5,
  finish: 6,
} as const;

const toolbarSlotKeys = [
  "leading",
  "roomAction",
  "secondaryAction",
  "ready",
  "summary",
  "navigation",
  "finish",
] as const;

function isNextStageDisabled({
  columns,
  cards,
  votes,
  discussionCardId,
  roomState,
}: ReturnType<typeof useRetro>) {
  if (roomState === "warmup") return false;

  const isLastTopic =
    roomState === "discuss" &&
    rankTopics(getTopics(cards, votes)).at(-1)?.id === discussionCardId;
  // During reflection `cards` are only the user's own; columns count them all.
  const hasTeamCards = columns.some((column) => column.teamCardsAmount > 0);
  return isLastTopic || !hasTeamCards;
}

export const Toolbox: React.FC = () => {
  const { t } = useTranslation("retro");
  const { showConfirm } = useConfirm();
  const retro = useRetro();
  const {
    cards,
    roomState,
    teamId,
    ready,
    setReady,
    readyPercentage,
    nextRoomState,
    prevRoomState,
    maxVotes,
    setMaxVotesAmount,
    votes,
    endRetro,
    slotMachineVisible,
    setSlotMachineVisible,
    deleteCard,
    warmup,
  } = retro;

  const { isAdmin } = useTeamRole(teamId ?? "");
  const { addReflectionCard, fetchReflectionCards } = useReflectionCardStore();
  const reflectionCardsCount = useReflectionCardStore(
    (state) => state.reflectionCards.length,
  );

  const { user } = useUser();
  const userVotes =
    maxVotes - votes.filter((vote) => user?.id === vote.voterId).length;
  const nextDisabled = isNextStageDisabled(retro);
  const prevDisabled = getPreviousStage(roomState, !!warmup) === null;
  const isVotingVisible = roomState === "vote";

  const { isActive: canReact } = useReactions();
  const { wheel, toggle: toggleWheel } = useReactionWheel();

  const reflectionCardsShelfButtonRef = useRef<HTMLButtonElement>(null);
  const [isReflectionCardsShelfOpen, setIsReflectionCardsShelfOpen] =
    useState(false);

  useEffect(() => {
    if (!teamId || roomState !== "reflection") {
      return;
    }

    const element = reflectionCardsShelfButtonRef.current;

    invariant(element);

    return combine(
      dropTargetForElements({
        element: element,
        canDrop: ({ source }) => isCard(source.data),
        onDrag: () => {
          setIsReflectionCardsShelfOpen(true);
        },
      }),
    );
  }, [teamId, roomState]);

  useEffect(() => {
    if (!teamId) {
      return;
    }

    fetchReflectionCards(teamId).then();
  }, [fetchReflectionCards, teamId]);

  if (!teamId) {
    return null;
  }

  const onFinishRetroPress = () => {
    showConfirm({
      title: t("toolbox.endRetroTitle"),
      content: t("toolbox.endRetroQuestion"),
      onConfirmed: endRetro,
    });
  };

  const onCardDrop = async (cardId: string) => {
    const card = cards.find((card) => card.id === cardId);

    if (!card) {
      return;
    }

    addReflectionCard(teamId, card.text).then(() => {
      deleteCard(cardId);
    });
  };

  const toolbarSlots: ReactNode[] = Array.from(
    { length: toolbarSlotKeys.length },
    () => null,
  );

  if (canReact) {
    toolbarSlots[TOOLBAR_SLOT.leading] = (
      <ReactionWheelToggle isOpen={wheel !== null} onToggle={toggleWheel} />
    );
  }

  if (isAdmin && roomState === "group") {
    toolbarSlots[TOOLBAR_SLOT.roomAction] = (
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              className="size-full"
              aria-label={t("toolbox.openSlotMachine")}
              onClick={() => setSlotMachineVisible(!slotMachineVisible)}
            />
          }
        >
          <SlotMachineIcon className="size-7" />
        </TooltipTrigger>
        <TooltipContent>{t("toolbox.openSlotMachine")}</TooltipContent>
      </Tooltip>
    );
  }

  toolbarSlots[TOOLBAR_SLOT.secondaryAction] = (
    <ToolboxSecondaryAction
      roomState={roomState}
      isAdmin={isAdmin}
      shelfButtonRef={reflectionCardsShelfButtonRef}
      onOpenShelf={() => setIsReflectionCardsShelfOpen(true)}
      reflectionCardsCount={reflectionCardsCount}
      maxVotes={maxVotes}
      setMaxVotesAmount={setMaxVotesAmount}
    />
  );

  toolbarSlots[TOOLBAR_SLOT.ready] = (
    <ToolboxReadyControl
      ready={ready}
      setReady={setReady}
      readyPercentage={readyPercentage}
    />
  );

  if (isVotingVisible) {
    toolbarSlots[TOOLBAR_SLOT.summary] = (
      <div
        data-testid="votes-left"
        className="flex size-full flex-col items-center justify-center rounded-lg bg-display text-center font-mono text-xs text-display-foreground shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)] wrap-break-word"
      >
        <span className="text-base font-semibold">{`${userVotes}/${maxVotes}`}</span>
        {t("toolbox.votesLeft", { count: maxVotes })}
      </div>
    );
  }

  toolbarSlots[TOOLBAR_SLOT.navigation] = (
    <ToolboxNavigation
      isAdmin={isAdmin}
      nextRoomState={nextRoomState}
      prevRoomState={prevRoomState}
      roomState={roomState}
      nextDisabled={nextDisabled}
      prevDisabled={prevDisabled}
    />
  );

  if (isAdmin) {
    toolbarSlots[TOOLBAR_SLOT.finish] = (
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="destructive"
              className="size-full"
              aria-label={t("toolbox.endRetro")}
              data-testid="finish-retro"
              onClick={onFinishRetroPress}
            />
          }
        >
          <FlagIcon className="size-6" />
        </TooltipTrigger>
        <TooltipContent>{t("toolbox.endRetro")}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <div
      className={
        "z-30 flex flex-row gap-2 px-2 fixed bottom-(--cookie-consent-height,0px) left-0 right-0 pointer-events-none"
      }
    >
      <ToolboxSlotMachine />

      {isReflectionCardsShelfOpen && (
        <ReflectionCardsShelf
          teamId={teamId}
          onCardDrop={onCardDrop}
          enableDrag
          onDismiss={() => setIsReflectionCardsShelfOpen(false)}
        />
      )}

      <TooltipProvider delay={700}>
        <div className="relative mx-auto w-full max-w-3xl">
          {wheel && (
            <ReactionWheel
              aim={wheel.aim}
              // Takes space on small screens, so that the slot machine moves up
              // over it. On the big ones it is next to the slot machine.
              className={
                "mb-2 lg:absolute lg:bottom-full lg:left-15 lg:-translate-x-1/2"
              }
            />
          )}
          {roomState && !wheel && (
            <StageHelp
              roomState={roomState}
              className={"absolute bottom-full left-4"}
            />
          )}
          <div
            {...reactionFloorProps}
            data-testid="retro-toolbar"
            className="relative grid w-full grid-cols-7 gap-2 max-sm:grid-cols-[repeat(5,minmax(0,1fr))_5.5rem_minmax(0,1fr)] max-sm:gap-1.5 rounded-t-2xl border-2 border-b-0 border-walnut-deep bg-walnut p-2 shadow-lg pointer-events-auto"
          >
            {toolbarSlotKeys.map((slotKey, index) => (
              <div
                className="relative h-16 min-w-0"
                key={slotKey}
                style={{ gridColumn: index + 1 }}
              >
                {toolbarSlots[index]}
              </div>
            ))}
          </div>
        </div>
      </TooltipProvider>
    </div>
  );
};
