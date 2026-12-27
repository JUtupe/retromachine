import type { TFunction } from "i18next";
import type React from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import type { VoteSummary } from "@/views/poker/components/summarizeVotes";

const displayClassName =
  "rounded-lg bg-display font-mono text-display-foreground shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)]";

/** Shown until the cards are revealed. */
export const PokerCardsCount: React.FC<{ count: number; total: number }> = ({
  count,
  total,
}) => {
  const { t } = useTranslation("poker");

  return (
    <p
      className={`${displayClassName} m-0 flex items-baseline gap-3 px-5 py-3`}
    >
      <span className="text-xs opacity-80 @xl:text-sm">
        {t("table.cardsCount")}
      </span>
      <span className="text-xl font-semibold @xl:text-3xl">
        {count}/{total}
      </span>
    </p>
  );
};

export const PokerResult: React.FC<{ summary: VoteSummary | null }> = ({
  summary,
}) => {
  const { t, i18n } = useTranslation("poker");
  const cells = summary ? getCells(summary, t, i18n.language) : [];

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
        <span className="px-4 text-sm">{t("result.noVotes")}</span>
      )}
    </output>
  );
};

const getCells = (
  summary: VoteSummary,
  t: TFunction<"poker">,
  language: string,
) => {
  if (summary.agreed) {
    return [{ label: t("result.agreed"), value: summary.topCards[0] }];
  }

  const cells: { label: string; value: string }[] = [
    { label: t("result.topCards"), value: getTopCardsLabel(summary, t) },
  ];

  if (summary.average !== null) {
    cells.push({
      label: t("result.average"),
      value: summary.average.toLocaleString(language, {
        maximumFractionDigits: 1,
      }),
    });
  }
  if (summary.range) {
    cells.push({
      label: t("result.range"),
      value: `${summary.range.min}–${summary.range.max}`,
    });
  }

  return cells;
};

/** With three or more cards tied there is no "most frequent" one to name. */
const getTopCardsLabel = ({ topCards }: VoteSummary, t: TFunction<"poker">) => {
  const [first, second] = topCards;
  if (topCards.length > 2) return t("result.noTopCards");
  return topCards.length === 2
    ? t("result.twoTopCards", { first, second })
    : first;
};
