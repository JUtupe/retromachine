import { AnimatePresence, domAnimation, LazyMotion, m } from "motion/react";
import type React from "react";
import { useTranslation } from "react-i18next";
import type { ActivePokerUser } from "shared/model/poker/poker.events";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type PokerPlayerProps = {
  user: ActivePokerUser;
  cardsRevealed: boolean;
  /** Voted for the lowest or the highest card on the table. */
  isOutlier?: boolean;
  /** Avatar only, as on narrow screens; the nick stays in the tooltip. */
  isCompact?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

// Sized by --poker-card-height, which the table derives from its own size.
const cardClassName =
  "absolute inset-0 flex items-center justify-center rounded-[18%/12%] font-mono font-semibold text-[length:calc(var(--poker-card-height)*0.3)]";

export const PokerPlayer: React.FC<PokerPlayerProps> = ({
  user,
  cardsRevealed,
  isOutlier = false,
  isCompact = false,
  className,
  style,
}) => {
  const { t } = useTranslation("poker");
  const isFaceUp = cardsRevealed && user.revealedCard !== null;

  return (
    <div
      className={cn("flex flex-col items-center gap-1.5", className)}
      style={style}
      data-testid="poker-player"
    >
      <div className="relative aspect-[2/3] h-(--poker-card-height)">
        {!isFaceUp && !user.hasSelectedCard && (
          <span
            className={cn(
              cardClassName,
              "border-2 border-dashed border-input bg-card/80 font-sans font-normal text-muted-foreground text-[length:max(calc(var(--poker-card-height)*0.13),0.5rem)]",
            )}
          >
            {cardsRevealed ? t("player.noCard") : t("player.thinking")}
          </span>
        )}

        <LazyMotion features={domAnimation}>
          <AnimatePresence initial={false}>
            {!isFaceUp && user.hasSelectedCard && (
              <m.span
                key="back"
                role="img"
                aria-label={t("player.cardPicked")}
                className={cn(
                  cardClassName,
                  "border-2 border-note bg-secondary bg-[repeating-linear-gradient(45deg,transparent_0_5px,rgba(251,243,226,0.22)_5px_7px)] shadow-md",
                )}
                initial={{ opacity: 0, y: 24, scale: 0.7 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, rotateY: 90 }}
                transition={{ duration: 0.16, ease: [0.2, 0.8, 0.2, 1] }}
              />
            )}
            {isFaceUp && (
              <m.span
                key={`face-${user.revealedCard}`}
                data-testid="poker-player-revealed-card"
                className={cn(
                  cardClassName,
                  "border-2 border-border bg-note text-note-foreground shadow-md",
                  isOutlier && "border-3 border-accent",
                  // Four characters, the longest label, need a smaller font.
                  Array.from(user.revealedCard ?? "").length > 3 &&
                    "text-[length:calc(var(--poker-card-height)*0.21)]",
                )}
                initial={{ opacity: 0, rotateY: -90 }}
                animate={{ opacity: 1, rotateY: 0 }}
                exit={{ opacity: 0, y: 24, scale: 0.7 }}
                transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {user.revealedCard}
              </m.span>
            )}
          </AnimatePresence>
        </LazyMotion>
      </div>

      <Tooltip>
        <TooltipTrigger
          render={
            <div
              className={cn(
                "pointer-events-auto flex items-center gap-1.5 rounded-full border border-border bg-note text-note-foreground shadow-sm",
                "p-0.5",
                !isCompact && "@xl:max-w-32 @xl:pr-2.5",
              )}
            >
              <UserAvatar
                size="sm"
                avatarUrl={user.avatarLink}
                name={user.nick}
              />
              <span
                className={cn(
                  "sr-only",
                  !isCompact &&
                    "@xl:not-sr-only @xl:truncate @xl:text-sm @xl:font-semibold",
                )}
              >
                {user.nick}
              </span>
            </div>
          }
        />
        <TooltipContent>{user.nick}</TooltipContent>
      </Tooltip>
    </div>
  );
};
