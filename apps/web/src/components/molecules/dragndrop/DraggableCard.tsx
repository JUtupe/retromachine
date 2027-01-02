import { combine } from "@atlaskit/pragmatic-drag-and-drop/combine";
import { draggable } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import React, { useEffect, useRef, useState } from "react";
import invariant from "tiny-invariant";
import dropCardAudio from "@/assets/sounds/card-drop.wav";
import pickCardAudio from "@/assets/sounds/card-pick.wav";
import type { DragPreviewCard } from "@/components/molecules/dragndrop/CardDragPreview";
import { getCard } from "@/components/molecules/dragndrop/dragndrop";
import { useCardDragPreview } from "@/components/molecules/dragndrop/useCardDragPreview";
import { useAudio } from "@/hooks/useAudio";
import { cn } from "@/lib/utils";

interface DraggableCardProps {
  className?: string;
  parentCardId: string | null;
  cardId: string;
  columnId: string;
  suggestionId?: string;
  /** The cards that move: the whole group for its first card, else just this one. */
  previewCards: DragPreviewCard[];
  children?: React.ReactNode;
  changeOpacityOnDrag?: boolean;
}

export const DraggableCard: React.FC<DraggableCardProps> = ({
  children,
  parentCardId,
  cardId,
  columnId,
  suggestionId,
  previewCards,
  className,
  changeOpacityOnDrag = false,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<boolean>(false);

  const { playAudio } = useAudio();
  const leadsTopic = previewCards.length > 1;
  const { onGenerateDragPreview, dragPreview } =
    useCardDragPreview(previewCards);

  useEffect(() => {
    const element = ref.current;

    invariant(element);

    return combine(
      draggable({
        element: element,
        onDragStart: () => {
          setDragging(true);
          playAudio(pickCardAudio).then();
        },
        onDrop: () => {
          setDragging(false);
          playAudio(dropCardAudio).then();
        },
        getInitialData: () =>
          getCard({ cardId, columnId, parentCardId, suggestionId, leadsTopic }),
        onGenerateDragPreview,
      }),
    );
  }, [
    playAudio,
    cardId,
    columnId,
    parentCardId,
    suggestionId,
    leadsTopic,
    onGenerateDragPreview,
  ]);

  return (
    <div
      ref={ref}
      className={cn(
        "cursor-grab relative",
        // The first card of a group gets no style of its own: CardGroup fades
        // the whole group, and the opacity must not be applied twice.
        dragging && changeOpacityOnDrag && "opacity-25",
        // Cards of a group overlap, so a card taken out of it leaves an opaque
        // slot; a transparent one would show the text of the card below.
        dragging &&
          !changeOpacityOnDrag &&
          parentCardId !== null &&
          "rounded-xl bg-card outline-1 -outline-offset-1 outline-dashed outline-input *:opacity-25",
        className,
      )}
    >
      {children}
      {dragPreview}
    </div>
  );
};
