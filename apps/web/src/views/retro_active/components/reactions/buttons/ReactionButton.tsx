import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import type { ReactionType } from "shared/model/retro/reactions";
import { cn } from "@/lib/utils";
import { reactionTypeProps } from "./reactionType";

/** Where the button is on the wheel. */
export type SeatProps = Required<Pick<ComponentProps<"button">, "style">>;

interface ReactionButtonProps extends Omit<ComponentProps<"button">, "type"> {
  reaction: ReactionType;
}

/** One hole of the wheel. A plain click has to work too, also from a keyboard. */
export const ReactionButton = ({
  reaction,
  children,
  className,
  ...props
}: ReactionButtonProps) => {
  const { t } = useTranslation("retro");

  return (
    <button
      type="button"
      aria-label={t(`reactions.${reaction}.name`)}
      aria-description={t(`reactions.${reaction}.hint`)}
      data-testid={`reaction-${reaction}`}
      {...reactionTypeProps(reaction)}
      onContextMenu={(event) => event.preventDefault()}
      className={cn(
        "group/reaction pointer-events-auto absolute flex size-16.5 -translate-1/2 cursor-grab touch-none items-center justify-center rounded-full bg-note text-note-foreground shadow-[inset_0_2px_5px_rgba(0,0,0,0.28)] outline-none select-none hover:ring-3 hover:ring-accent focus-visible:ring-3 focus-visible:ring-ring active:cursor-grabbing",
        className,
      )}
      {...props}
    >
      <span className="block size-11 transition-transform duration-150 group-hover/reaction:scale-110">
        {children}
      </span>
    </button>
  );
};
