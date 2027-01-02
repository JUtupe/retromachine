import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  InboxIcon,
  ThumbsUpIcon,
} from "lucide-react";
import type { Ref } from "react";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { MAX_VOTES_PER_USER } from "shared/model/retro/retro.commands";
import { getNextStage, getPreviousStage } from "shared/model/retro/stages";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { useRetro } from "@/context/retro/RetroContext.hook";
import useClickOutside from "@/hooks/useClickOutside";
import { ToolboxSimilarCards } from "./ToolboxSimilarCards";

type RetroActions = ReturnType<typeof useRetro>;
type NavigationProps = Pick<
  RetroActions,
  "nextRoomState" | "prevRoomState" | "roomState"
> & {
  isAdmin: boolean;
  nextDisabled: boolean;
  prevDisabled: boolean;
};
export function ToolboxNavigation({
  isAdmin,
  nextRoomState,
  prevRoomState,
  roomState,
  nextDisabled,
  prevDisabled,
}: NavigationProps) {
  const { t } = useTranslation("retro");
  if (!isAdmin) return null;
  const nextStage = getNextStage(roomState);
  const previousStage = getPreviousStage(roomState, true);
  let previousLabel: string = t("navigation.backUnavailable");
  if (roomState === "discuss") {
    previousLabel = t("navigation.previousTopic");
  } else if (previousStage) {
    previousLabel = t("navigation.back", {
      stage: t(`stages.${previousStage}.name`),
    });
  }
  return (
    <div className="flex h-full justify-between gap-2">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              className="h-full min-w-10 shrink grow p-0"
              aria-label={t("navigation.previousStage")}
              data-testid="prev-stage"
              disabled={prevDisabled}
              onClick={prevRoomState}
            />
          }
        >
          <ArrowLeftIcon className="size-6" />
        </TooltipTrigger>
        <TooltipContent>{previousLabel}</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              className="h-full min-w-10 shrink grow p-0"
              aria-label={t("navigation.nextStage")}
              data-testid="next-stage"
              disabled={nextDisabled}
              onClick={nextRoomState}
            />
          }
        >
          <ArrowRightIcon className="size-6" />
        </TooltipTrigger>
        <TooltipContent>
          {nextStage
            ? t("navigation.next", { stage: t(`stages.${nextStage}.name`) })
            : t("navigation.nextTopic")}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
export function ToolboxReadyControl({
  ready,
  setReady,
  readyPercentage,
}: Pick<RetroActions, "ready" | "setReady" | "readyPercentage">) {
  const { t } = useTranslation("retro");
  const label = ready ? t("toolbox.notReady") : t("toolbox.ready");
  return (
    <div className="flex h-full flex-col justify-center gap-2">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              className="grow w-full"
              aria-label={label}
              data-testid="ready-toggle"
              onClick={() => setReady(!ready)}
            />
          }
        >
          <CheckIcon className="size-6" />
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <Progress value={readyPercentage} />
    </div>
  );
}
export function ToolboxVoteControl({
  maxVotes,
  setMaxVotesAmount,
}: Pick<RetroActions, "maxVotes" | "setMaxVotesAmount">) {
  const { t } = useTranslation("retro");
  const [isVoteOpen, setOpenVote] = useState(false);
  const votePopover = useRef<HTMLDivElement>(null);
  const closeVote = useCallback(() => setOpenVote(false), []);
  useClickOutside(votePopover, closeVote);
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              className="size-full"
              aria-label={t("toolbox.setVotes")}
              data-testid="vote-limit"
              onClick={() => setOpenVote(true)}
            />
          }
        >
          <ThumbsUpIcon />
        </TooltipTrigger>
        <TooltipContent>{t("toolbox.setVotes")}</TooltipContent>
      </Tooltip>
      {isVoteOpen && (
        <div
          className="absolute bottom-[calc(100%+1.5rem)] flex flex-col rounded-xl border-2 border-accent bg-popover p-2 text-popover-foreground shadow-md"
          ref={votePopover}
        >
          <div className="text-center text-sm">
            {t("toolbox.votesPerPerson", { count: maxVotes })}
          </div>
          <div className="flex h-[30px] w-full justify-between gap-2 pt-1">
            <Button
              className="grow"
              size="sm"
              aria-label={t("toolbox.decreaseVotes")}
              data-testid="vote-limit-decrease"
              onClick={() => maxVotes > 0 && setMaxVotesAmount(maxVotes - 1)}
            >
              -
            </Button>
            <div
              data-testid="vote-limit-value"
              className="flex h-[30px] min-w-[50px] items-center justify-center rounded bg-display font-mono text-display-foreground"
            >
              {maxVotes}
            </div>
            <Button
              className="grow"
              size="sm"
              aria-label={t("toolbox.increaseVotes")}
              data-testid="vote-limit-increase"
              disabled={maxVotes >= MAX_VOTES_PER_USER}
              onClick={() =>
                maxVotes < MAX_VOTES_PER_USER && setMaxVotesAmount(maxVotes + 1)
              }
            >
              +
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

interface SecondaryActionProps
  extends Pick<RetroActions, "roomState" | "maxVotes" | "setMaxVotesAmount"> {
  isAdmin: boolean;
  shelfButtonRef: Ref<HTMLButtonElement>;
  onOpenShelf: () => void;
  reflectionCardsCount: number;
}
export function ToolboxSecondaryAction({
  roomState,
  isAdmin,
  shelfButtonRef,
  onOpenShelf,
  reflectionCardsCount,
  maxVotes,
  setMaxVotesAmount,
}: SecondaryActionProps) {
  const { t } = useTranslation("retro");
  if (roomState === "reflection") {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              ref={shelfButtonRef}
              className="relative flex size-full flex-col items-center justify-center gap-1 border-2 border-accent border-dashed bg-note px-1 text-xs text-foreground hover:bg-accent/30 sm:text-sm"
              aria-label={
                reflectionCardsCount > 0
                  ? t("notes.openWithNumber", { number: reflectionCardsCount })
                  : t("notes.open")
              }
              data-testid="open-shelf"
              onClick={onOpenShelf}
            />
          }
        >
          <InboxIcon className="size-5" />
          {t("notes.title")}
          {reflectionCardsCount > 0 && (
            <span className="absolute -top-2 -right-2 grid min-w-5 place-items-center rounded-full bg-destructive px-1 font-mono text-destructive-foreground text-xs leading-5">
              {reflectionCardsCount}
            </span>
          )}
        </TooltipTrigger>
        <TooltipContent>{t("notes.tooltip")}</TooltipContent>
      </Tooltip>
    );
  } else if (roomState === "vote" && isAdmin) {
    return (
      <ToolboxVoteControl
        maxVotes={maxVotes}
        setMaxVotesAmount={setMaxVotesAmount}
      />
    );
  } else if (roomState === "group" && isAdmin) {
    return <ToolboxSimilarCards />;
  }
  return null;
}
