import type React from "react";
import { useTranslation } from "react-i18next";
import type { PokerCard } from "shared/model/poker/poker.types";
import { PokerToolbarCard } from "@/views/poker/components/PokerToolbarCard";

type PokerToolbarProps = {
  cards: readonly PokerCard[];
  selectedCard?: PokerCard;
  cardVoteCounts?: Partial<Record<PokerCard, number>>;
  onCardSelect: (card: PokerCard | null) => void;
};

export const PokerToolbar: React.FC<PokerToolbarProps> = ({
  cards,
  selectedCard,
  cardVoteCounts,
  onCardSelect,
}) => {
  const { t } = useTranslation("poker");

  return (
    <div className="pointer-events-none fixed right-0 bottom-(--cookie-consent-height,0px) left-0 z-30 flex px-2">
      <div
        className="pointer-events-auto relative mx-auto flex h-20 w-full max-w-3xl items-end justify-center gap-1 overflow-visible md:gap-2 rounded-t-2xl border-2 border-b-0 border-walnut-deep bg-walnut px-2 pt-2 md:px-4 pb-3 shadow-lg"
        role="toolbar"
        aria-label={t("toolbar.label")}
      >
        {cards.map((card) => {
          return (
            <PokerToolbarCard
              key={card}
              card={card}
              isSelected={selectedCard === card}
              voteCount={cardVoteCounts?.[card] ?? 0}
              onSelect={onCardSelect}
            />
          );
        })}
      </div>
    </div>
  );
};
