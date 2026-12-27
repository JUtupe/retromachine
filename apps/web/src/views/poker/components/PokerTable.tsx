import { EyeIcon, RotateCcwIcon } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import type { ActivePokerUser } from "shared/model/poker/poker.events";
import type { PokerCard } from "shared/model/poker/poker.types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PokerPlayer } from "@/views/poker/components/PokerPlayer";
import {
  PokerCardsCount,
  PokerResult,
} from "@/views/poker/components/PokerResult";
import { summarizeVotes } from "@/views/poker/components/summarizeVotes";

type PokerTableProps = {
  users: ActivePokerUser[];
  deckCards: PokerCard[];
  currentUserId?: string;
  cardsRevealed: boolean;
  onRevealCards: () => void;
  onClearTable: () => void;
};

/** Above this many seats the nicks no longer fit next to each other. */
const maxSeatsWithNicks = 8;
const seatRadiusX = 43;
const seatRadiusY = 40;
/** Typical width to height ratio of the ring of seats on a desktop screen. */
const tableAspectRatio = 1.7;

const keyClassName = "pointer-events-auto h-11 px-4 text-base";
const secondaryKeyClassName =
  "bg-note text-note-foreground hover:bg-muted dark:bg-note";

export const PokerTable: React.FC<PokerTableProps> = ({
  users,
  deckCards,
  currentUserId,
  cardsRevealed,
  onRevealCards,
  onClearTable,
}) => {
  const { t } = useTranslation("poker");
  const seats = seatCurrentUserFirst(users, currentUserId);
  const seatAngles = getSeatAngles(seats.length);
  const isCompact = seats.length > maxSeatsWithNicks;
  const summary = cardsRevealed
    ? summarizeVotes(
        users.flatMap((user) =>
          user.revealedCard === null ? [] : [user.revealedCard],
        ),
        deckCards,
      )
    : null;

  return (
    <section
      className="pointer-events-none mx-auto size-full max-w-5xl @container-size"
      aria-label={t("table.label")}
    >
      <div
        className={cn(
          "relative size-full",
          isCompact
            ? "[--poker-card-height:min(11cqh,13cqw,4rem)]"
            : "[--poker-card-height:min(14cqh,18cqw,5.5rem)]",
        )}
      >
        <div className="absolute inset-x-[14%] inset-y-[25%] rounded-[6rem] border-2 border-walnut-deep bg-walnut p-2 shadow-[0_10px_0_var(--walnut-deep),0_24px_40px_rgba(42,29,20,0.25)] @xl:inset-x-[17%] @xl:rounded-full @xl:p-5 [@container_(max-height:30rem)]:p-2">
          <div className="flex size-full flex-col items-center justify-center gap-3 rounded-[inherit] bg-walnut-deep shadow-[inset_0_4px_0_rgba(0,0,0,0.22)] @xl:gap-4 [@container_(max-height:30rem)]:gap-3">
            {cardsRevealed ? (
              <PokerResult summary={summary} />
            ) : (
              <PokerCardsCount
                count={users.filter((user) => user.hasSelectedCard).length}
                total={users.length}
              />
            )}

            <div className="flex flex-col items-center gap-2 @xl:flex-row @xl:gap-3">
              {cardsRevealed ? (
                <>
                  <Button className={keyClassName} onClick={onClearTable}>
                    <RotateCcwIcon data-icon="inline-start" />
                    {t("table.newRound")}
                  </Button>
                  <Button
                    className={cn(keyClassName, secondaryKeyClassName)}
                    variant="outline"
                    onClick={onRevealCards}
                  >
                    {t("table.revealAgain")}
                  </Button>
                </>
              ) : (
                <>
                  <Button className={keyClassName} onClick={onRevealCards}>
                    <EyeIcon data-icon="inline-start" />
                    {t("table.revealCards")}
                  </Button>
                  <Button
                    className={cn(keyClassName, secondaryKeyClassName)}
                    variant="outline"
                    onClick={onClearTable}
                  >
                    {t("table.clear")}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {seats.map((user, index) => {
          const angle = seatAngles[index];

          return (
            <PokerPlayer
              key={user.userId}
              user={user}
              cardsRevealed={cardsRevealed}
              isOutlier={
                user.revealedCard !== null &&
                summary?.outliers.has(user.revealedCard)
              }
              isCompact={isCompact}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{
                left: `${50 + Math.cos(angle) * seatRadiusX}%`,
                top: `${50 + Math.sin(angle) * seatRadiusY}%`,
              }}
            />
          );
        })}
      </div>
    </section>
  );
};

/** The current user always sits at the bottom, next to their own cards. */
const seatCurrentUserFirst = (
  users: ActivePokerUser[],
  currentUserId?: string,
) => [
  ...users.filter((user) => user.userId === currentUserId),
  ...users.filter((user) => user.userId !== currentUserId),
];

/**
 * Angles of the seats, clockwise from the bottom. Spaced by distance along the
 * edge, not by angle: equal angles would crowd the seats at the narrow ends.
 */
const getSeatAngles = (seatsCount: number) => {
  const samples = 720;
  const step = (Math.PI * 2) / samples;
  const distances = [0];

  for (let index = 0; index < samples; index++) {
    const angle = Math.PI / 2 + (index + 0.5) * step;
    distances.push(
      distances[index] +
        Math.hypot(Math.sin(angle) * tableAspectRatio, Math.cos(angle)),
    );
  }

  return Array.from({ length: seatsCount }, (_, seat) => {
    const target = (seat / seatsCount) * distances[samples];
    const index = distances.findIndex((distance) => distance >= target);
    return Math.PI / 2 + index * step;
  });
};
