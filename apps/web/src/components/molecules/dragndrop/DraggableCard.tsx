import { combine } from "@atlaskit/pragmatic-drag-and-drop/combine";
import { draggable } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import React, { useContext, useEffect, useRef, useState } from "react";
import invariant from "tiny-invariant";
import dropCardAudio from "@/assets/sounds/card-drop.wav";
import pickCardAudio from "@/assets/sounds/card-pick.wav";
import type { DragPreviewCard } from "@/components/molecules/dragndrop/CardDragPreview";
import { getCard } from "@/components/molecules/dragndrop/dragndrop";
import { SortLayoutContext } from "@/components/molecules/dragndrop/SortLayout.context";
import { useCardDragPreview } from "@/components/molecules/dragndrop/useCardDragPreview";
import { useAudio } from "@/hooks/useAudio";
import { cn } from "@/lib/utils";

interface DraggableCardProps {
  className?: string;
  parentCardId: string | null;
  cardId: string;
  columnId: string;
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
  previewCards,
  className,
  changeOpacityOnDrag = false,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<boolean>(false);
  const sortLayout = useContext(SortLayoutContext);
  const shift = sortLayout?.shifts.get(cardId);

  const { playAudio } = useAudio();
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
        getInitialData: () => getCard({ cardId, columnId, parentCardId }),
        onGenerateDragPreview,
      }),
    );
  }, [playAudio, cardId, columnId, parentCardId, onGenerateDragPreview]);

  return (
    <div
      ref={ref}
      data-draggable-card-id={cardId}
      style={shift ? { transform: `translateY(${shift}px)` } : undefined}
      className={cn(
        "cursor-grab relative",
        // Only during a drag: after the drop the cards are already in place.
        sortLayout && "transition-transform duration-150 ease-out",
        // `SortableCards` shows the gap where the card would land instead.
        sortLayout?.draggedCardId === cardId && "invisible",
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
