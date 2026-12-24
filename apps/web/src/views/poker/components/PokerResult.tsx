import type React from "react";
import { cn } from "@/lib/utils";
import type { VoteSummary } from "@/views/poker/components/summarizeVotes";

const displayClassName =
  "rounded-lg bg-display font-mono text-display-foreground shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)]";

/** Shown until the cards are revealed. */
export const PokerCardsCount: React.FC<{ count: number; total: number }> = ({
  count,
  total,
}) => (
  <p className={`${displayClassName} m-0 flex items-baseline gap-3 px-5 py-3`}>
    <span className="text-xs opacity-80 @xl:text-sm">Karty na stole</span>
    <span className="text-xl font-semibold @xl:text-3xl">
      {count}/{total}
    </span>
  </p>
);

export const PokerResult: React.FC<{ summary: VoteSummary | null }> = ({
  summary,
}) => {
  const cells = summary ? getCells(summary) : [];

  return (
    <output
      aria-live="polite"
      data-testid="poker-result"
      className={`${displayClassName} flex flex-col gap-1 px-3 py-3 @xl:flex-row @xl:gap-0 @xl:divide-x @xl:divide-display-foreground/20 @xl:px-0 @xl:py-4`}
    >
      {summary ? (
        cells.map(({ label, value }) => (
          <span
            key={label}
            className={cn(
              "flex items-baseline justify-between gap-2",
              // Decks without numbers have fewer results but longer cards.
              summary.average === null && "flex-col items-center gap-0",
              "@xl:min-w-28 @xl:flex-col @xl:items-center @xl:gap-1 @xl:px-4 @4xl:min-w-36",
            )}
          >
            <span className="text-xs opacity-80 @xl:text-sm">{label}</span>{" "}
            <span className="text-lg leading-tight font-semibold @xl:text-2xl @4xl:text-3xl">
              {value}
            </span>
          </span>
        ))
      ) : (
        <span className="px-4 text-sm">Nikt nie wybrał karty</span>
      )}
    </output>
  );
};

const getCells = (summary: VoteSummary) => {
  if (summary.agreed) return [{ label: "Zgoda", value: summary.topCards[0] }];

  const cells = [{ label: "Najczęściej", value: getTopCardsLabel(summary) }];

  if (summary.average !== null) {
    cells.push({
      label: "Średnia",
      value: summary.average.toLocaleString("pl-PL", {
        maximumFractionDigits: 1,
      }),
    });
  }
  if (summary.range) {
    cells.push({
      label: "Rozrzut",
      value: `${summary.range.min}–${summary.range.max}`,
    });
  }

  return cells;
};

/** With three or more cards tied there is no "most frequent" one to name. */
const getTopCardsLabel = ({ topCards }: VoteSummary) =>
  topCards.length > 2 ? "brak" : topCards.join(" i ");
