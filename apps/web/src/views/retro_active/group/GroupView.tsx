import { CombineIcon } from "lucide-react";
import { MotionConfig } from "motion/react";
import type React from "react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Card,
  CardAuthor,
  CardContent,
} from "@/components/molecules/card/Card";
import { Column } from "@/components/molecules/column/Column";
import { ColumnTabs } from "@/components/molecules/column_tabs/ColumnTabs";
import { CardGroup } from "@/components/molecules/dragndrop/CardGroup";
import { ColumnCards } from "@/components/molecules/dragndrop/ColumnCards";
import { DraggableCard } from "@/components/molecules/dragndrop/DraggableCard";
import { GroupLabel } from "@/components/molecules/dragndrop/GroupLabel";
import { SLOT_MACHINE_ANIMATION_DURATION } from "@/components/organisms/slot_machine/SlotMachine";
import { useRetro } from "@/context/retro/RetroContext.hook";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import { type GroupBlock, getGroupBlocks } from "./groupBlocks";
import { SuggestionTray } from "./SuggestionTray";

export const GroupView: React.FC = () => {
  const { t } = useTranslation("retro");
  const {
    teamUsers,
    columns,
    cards,
    moveCard,
    slotMachineVisible,
    highlightedUserId,
    suggestions,
    suggestionReveal,
    markedCardIds,
    isSuggesting,
    acceptSuggestion,
    rejectSuggestion,
    addCardToSuggestion,
  } = useRetro();
  const delayedHighlightedUserId = useDebounce(
    highlightedUserId,
    SLOT_MACHINE_ANIMATION_DURATION,
  );
  const blocks = useMemo(
    () => getGroupBlocks(cards, suggestions),
    [cards, suggestions],
  );
  const columnBlocks = columns.map((column) => ({
    column,
    blocks: blocks.filter((block) => block.cards[0].columnId === column.id),
  }));

  const getHint = () => {
    if (isSuggesting) return t("group.suggestions.searchingHint");
    if (suggestionReveal || suggestions.length > 0) {
      return t("group.suggestions.hint");
    }
    return t("group.hint");
  };

  const renderBlock = ({ id, cards, suggestion }: GroupBlock) => {
    const isHidden =
      slotMachineVisible &&
      delayedHighlightedUserId !== null &&
      !cards.some((card) => card.authorId === delayedHighlightedUserId);
    const columnId = cards[0].columnId;

    const blockCards = cards.map((card) => {
      const user = teamUsers.find((user) => user.id === card.authorId);

      return {
        id: card.id,
        parentCardId: card.parentCardId,
        text: card.text,
        author: {
          avatar: user?.avatar_link || "",
          name: user?.nick || "",
          id: card.authorId,
        },
      };
    });
    const draggableCards = blockCards.map((card, index) => (
      <DraggableCard
        key={card.id}
        parentCardId={card.parentCardId}
        cardId={card.id}
        columnId={columnId}
        suggestionId={suggestion?.id}
        previewCards={index === 0 && !suggestion ? blockCards : [card]}
        className={cn(index > 0 && !suggestion && "-mt-20")}
      >
        <Card
          id={card.id}
          className={cn(
            markedCardIds.includes(card.id) &&
              "outline-3 -outline-offset-1 outline-accent",
          )}
        >
          <CardContent text={card.text} />
          <CardAuthor author={card.author} />
        </Card>
      </DraggableCard>
    ));
    const className = cn("transition-opacity", isHidden && "opacity-30");

    if (suggestion) {
      return (
        <SuggestionTray
          key={id}
          suggestionId={id}
          count={cards.length}
          isArriving={suggestionReveal?.queue[0] === id}
          className={className}
          onAccept={acceptSuggestion}
          onReject={rejectSuggestion}
          onCardAdded={addCardToSuggestion}
        >
          {draggableCards}
        </SuggestionTray>
      );
    }

    return (
      <div key={id} className={"flex flex-col gap-1"}>
        {cards.length > 1 && (
          <GroupLabel count={cards.length} data-testid="group-label" />
        )}
        <CardGroup
          parentCardId={id}
          columnId={columnId}
          className={className}
          onCardDropped={moveCard}
        >
          {draggableCards}
        </CardGroup>
      </div>
    );
  };

  return (
    <MotionConfig reducedMotion={"user"}>
      <div className={"flex h-full flex-col"}>
        <p
          className={
            "m-0 mx-2 mt-2 flex items-center gap-2 rounded-lg border-2 border-dashed border-accent bg-note px-3 py-2 text-sm"
          }
          aria-live="polite"
          data-testid="group-hint"
        >
          <CombineIcon
            aria-hidden
            className={"size-4 shrink-0 text-secondary"}
          />
          {getHint()}
        </p>
        <ColumnTabs
          columns={columnBlocks.map(({ column, blocks }) => ({
            ...column,
            suggestions: blocks.filter((block) => block.suggestion).length,
          }))}
          className={cn(slotMachineVisible && "pb-28")}
        >
          {columnBlocks.map(({ column, blocks }) => (
            <Column
              key={column.id}
              columnData={{
                name: column.name,
                description: column.description,
              }}
            >
              <ColumnCards columnId={column.id} onCardDropped={moveCard}>
                {blocks
                  .sort((a, b) => {
                    const authorA = a.cards[0].authorId;
                    const authorB = b.cards[0].authorId;
                    if (!slotMachineVisible || authorA === authorB) return 0;
                    if (authorA === delayedHighlightedUserId) return -1;
                    if (authorB === delayedHighlightedUserId) return 1;
                    return 0;
                  })
                  .map(renderBlock)}
              </ColumnCards>
            </Column>
          ))}
        </ColumnTabs>
      </div>
    </MotionConfig>
  );
};
