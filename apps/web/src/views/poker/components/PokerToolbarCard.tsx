import type React from "react";
import { useTranslation } from "react-i18next";
import type { PokerCard } from "shared/model/poker/poker.types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type PokerToolbarCardProps = {
  card: PokerCard;
  isSelected: boolean;
  voteCount: number;
  onSelect: (card: PokerCard | null) => void;
};

export const PokerToolbarCard: React.FC<PokerToolbarCardProps> = ({
  card,
  isSelected,
  voteCount,
  onSelect,
}) => {
  const { t } = useTranslation("poker");
  const action = isSelected ? "deselect" : "select";

  return (
    <button
      type="button"
      data-testid={`poker-card-${card}`}
      aria-pressed={isSelected}
      aria-label={
        voteCount > 0
          ? t(`toolbar.${action}WithVotes`, { card, votes: voteCount })
          : t(`toolbar.${action}`, { card })
      }
      className={cn(
        "relative flex aspect-[2/3] w-16 shrink-0 select-none items-center justify-center rounded-xl border-2 border-border bg-note font-mono font-semibold text-note-foreground text-xl shadow-[0_4px_0_var(--walnut-deep)] outline-none transition-all duration-200 hover:-translate-y-1 hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 max-md:min-w-7 max-md:shrink max-md:text-base",
        isSelected &&
          "-translate-y-3 border-3 border-accent hover:-translate-y-3 hover:bg-note",
      )}
      onClick={() => onSelect(isSelected ? null : card)}
    >
      {card}
      {voteCount > 0 && (
        <Badge
          variant="secondary"
          className="pointer-events-none absolute -top-2 -right-2 min-w-6 border-2 border-background px-1.5 py-0 font-mono text-xs leading-5"
          aria-hidden="true"
          data-testid={`poker-card-${card}-vote-count`}
        >
          {voteCount}
        </Badge>
      )}
    </button>
  );
};
