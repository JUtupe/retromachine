import { AnimatePresence, domAnimation, LazyMotion, m } from "motion/react";
import type React from "react";
import { useContext } from "react";
import { CardMotionContext } from "@/components/molecules/card_motion/CardMotion.context";
import { getUserColor } from "@/components/molecules/card_motion/movement";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";

interface MovedByMarkProps {
  cardIds: string[];
}

/** Shows who has just moved one of the cards, over the element around it. */
export const MovedByMark: React.FC<MovedByMarkProps> = ({ cardIds }) => {
  const { moves, teamUsers } = useContext(CardMotionContext);
  const move = moves.findLast(({ cardId }) => cardIds.includes(cardId));
  const user = teamUsers.find(({ id }) => id === move?.userId);
  const color =
    move &&
    getUserColor(
      move.userId,
      teamUsers.map(({ id }) => id),
    );

  return (
    <LazyMotion features={domAnimation}>
      <AnimatePresence>
        {move && (
          <m.div
            key={move.id}
            aria-hidden
            data-testid="moved-by"
            className={
              "pointer-events-none absolute inset-0 z-2 rounded-xl outline-2 -outline-offset-1"
            }
            style={{ outlineColor: color }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <UserAvatar
              size={"sm"}
              className={"absolute -top-2.5 -right-1 ring-2"}
              style={{ "--tw-ring-color": color } as React.CSSProperties}
              avatarUrl={user?.avatar_link}
              name={user?.nick}
            />
          </m.div>
        )}
      </AnimatePresence>
    </LazyMotion>
  );
};
