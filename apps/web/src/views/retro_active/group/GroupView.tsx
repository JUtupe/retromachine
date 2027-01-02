import { CombineIcon } from "lucide-react";
import type React from "react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { getTopics } from "shared/model/retro/topics";
import {
  Card,
  CardAuthor,
  CardContent,
} from "@/components/molecules/card/Card";
import { CardMotion } from "@/components/molecules/card_motion/CardMotion";
import { Column } from "@/components/molecules/column/Column";
import { ColumnTabs } from "@/components/molecules/column_tabs/ColumnTabs";
import { CardGroup } from "@/components/molecules/dragndrop/CardGroup";
import { DraggableCard } from "@/components/molecules/dragndrop/DraggableCard";
import { GroupLabel } from "@/components/molecules/dragndrop/GroupLabel";
import { SortableCards } from "@/components/molecules/dragndrop/SortableCards";
import { SortableItem } from "@/components/molecules/dragndrop/SortableItem";
import { SLOT_MACHINE_ANIMATION_DURATION } from "@/components/organisms/slot_machine/SlotMachine";
import { useRetro } from "@/context/retro/RetroContext.hook";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";

export const GroupView: React.FC = () => {
  const { t } = useTranslation("retro");
  const {
    teamUsers,
    columns,
    cards,
    recentMoves,
    moveCard,
    stackCard,
    slotMachineVisible,
    highlightedUserId,
  } = useRetro();
  const delayedHighlightedUserId = useDebounce(
    highlightedUserId,
    SLOT_MACHINE_ANIMATION_DURATION,
  );
  const topics = useMemo(() => getTopics(cards), [cards]);
  /** The slot machine shows the cards of the drawn person above the others. */
  const getSection = (authorId: string | undefined) =>
    slotMachineVisible && authorId !== delayedHighlightedUserId ? 1 : 0;

  return (
    <div className={"flex h-full flex-col"}>
      <p
        className={
          "m-0 mx-2 mt-2 flex items-center gap-2 rounded-lg border-2 border-dashed border-accent bg-note px-3 py-2 text-sm"
        }
        data-testid="group-hint"
      >
        <CombineIcon aria-hidden className={"size-4 shrink-0 text-secondary"} />
        {t("group.hint")}
      </p>
      <CardMotion moves={recentMoves} teamUsers={teamUsers}>
        <ColumnTabs
          columns={columns}
          className={cn(slotMachineVisible && "pb-28")}
        >
          {columns.map((column) => {
            return (
              <Column
                key={column.id}
                columnData={{
                  name: column.name,
                  description: column.description,
                }}
              >
                <SortableCards
                  getSection={(cardId) =>
                    getSection(cards.find(({ id }) => id === cardId)?.authorId)
                  }
                  onCardDropped={({ cardId, previousId, nextId }) =>
                    moveCard({
                      cardId,
                      columnId: column.id,
                      previousTopicId: previousId,
                      nextTopicId: nextId,
                    })
                  }
                  onCardStacked={({ cardId, targetId }) =>
                    stackCard({ cardId, parentCardId: targetId })
                  }
                >
                  {topics
                    .filter((topic) => topic.cards[0].columnId === column.id)
                    .sort(
                      (a, b) =>
                        getSection(a.cards[0].authorId) -
                        getSection(b.cards[0].authorId),
                    )
                    .map((topic) => {
                      const isTopicHidden =
                        slotMachineVisible &&
                        delayedHighlightedUserId !== null &&
                        !topic.cards.some(
                          (card) => card.authorId === delayedHighlightedUserId,
                        );

                      const topicCards = topic.cards.map((card) => {
                        const user = teamUsers.find(
                          (user) => user.id === card.authorId,
                        );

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

                      return (
                        <SortableItem
                          key={topic.id}
                          id={topic.id}
                          cardIds={topicCards.map(({ id }) => id)}
                        >
                          <div className={"flex flex-col gap-1"}>
                            {topic.cards.length > 1 && (
                              <GroupLabel
                                count={topic.cards.length}
                                data-testid="group-label"
                              />
                            )}
                            <CardGroup
                              className={cn(
                                "transition-opacity",
                                isTopicHidden && "opacity-30",
                              )}
                            >
                              {topicCards.map((card, index) => (
                                <DraggableCard
                                  key={card.id}
                                  parentCardId={card.parentCardId}
                                  cardId={card.id}
                                  columnId={column.id}
                                  previewCards={
                                    index === 0 ? topicCards : [card]
                                  }
                                  className={cn(
                                    index === 0 ? "mt-0" : "-mt-20",
                                  )}
                                >
                                  <Card id={card.id} animatesMoves={false}>
                                    <CardContent text={card.text} />
                                    <CardAuthor author={card.author} />
                                  </Card>
                                </DraggableCard>
                              ))}
                            </CardGroup>
                          </div>
                        </SortableItem>
                      );
                    })}
                </SortableCards>
              </Column>
            );
          })}
        </ColumnTabs>
      </CardMotion>
    </div>
  );
};
