import { dropTargetForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { XIcon } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import invariant from "tiny-invariant";
import { isCard } from "@/components/molecules/dragndrop/dragndrop";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SuggestionTrayProps {
  suggestionId: string;
  count: number;
  /** More cards are on their way. */
  isArriving?: boolean;
  onAccept: (suggestionId: string) => void;
  onReject: (suggestionId: string) => void;
  onCardAdded: (suggestionId: string, cardId: string) => void;
  className?: string;
  children: React.ReactNode;
}

/** Holds cards that look alike until the team joins them or says no. */
export const SuggestionTray: React.FC<SuggestionTrayProps> = ({
  suggestionId,
  count,
  isArriving = false,
  onAccept,
  onReject,
  onCardAdded,
  className,
  children,
}) => {
  const { t } = useTranslation("retro");
  const ref = useRef<HTMLDivElement>(null);
  const [isDraggedOver, setIsDraggedOver] = useState(false);

  useEffect(() => {
    const element = ref.current;
    invariant(element);

    return dropTargetForElements({
      element,
      // Its own cards too: otherwise a card put back would land in the column
      // below, which takes it out.
      canDrop: ({ source }) => isCard(source.data) && !source.data.leadsTopic,
      onDragEnter: ({ source }) =>
        setIsDraggedOver(
          isCard(source.data) && source.data.suggestionId !== suggestionId,
        ),
      onDragLeave: () => setIsDraggedOver(false),
      onDrop: ({ source }) => {
        setIsDraggedOver(false);
        const { data } = source;
        if (isCard(data) && data.suggestionId !== suggestionId) {
          onCardAdded(suggestionId, data.cardId);
        }
      },
    });
  }, [suggestionId, onCardAdded]);

  return (
    <div
      ref={ref}
      data-testid="suggestion"
      className={cn(
        "flex flex-col gap-2 rounded-2xl bg-border/60 p-2",
        // The arriving card flies over the ones between.
        isArriving && "relative z-10",
        isDraggedOver && "ring-2 ring-primary",
        className,
      )}
    >
      <div className={"flex items-center gap-2 pl-1"}>
        <span className={"flex-1 text-sm font-semibold"}>
          {t("group.suggestions.count", { count })}
        </span>
        <Button
          disabled={isArriving}
          data-testid="suggestion-accept"
          onClick={() => onAccept(suggestionId)}
        >
          {t("group.suggestions.accept")}
        </Button>
        <Button
          variant={"outline"}
          className={"w-8 px-0"}
          disabled={isArriving}
          aria-label={t("group.suggestions.reject")}
          title={t("group.suggestions.reject")}
          data-testid="suggestion-reject"
          onClick={() => onReject(suggestionId)}
        >
          <XIcon />
        </Button>
      </div>
      {children}
    </div>
  );
};
