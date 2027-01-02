import {
  dropTargetForElements,
  type ElementDragPayload,
} from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import type { Input } from "@atlaskit/pragmatic-drag-and-drop/types";
import { DropIndicator } from "@atlaskit/pragmatic-drag-and-drop-react-drop-indicator/box";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import invariant from "tiny-invariant";
import { isCard } from "@/components/molecules/dragndrop/dragndrop";
import { findDropSlot } from "@/components/molecules/dragndrop/dropSlot";
import { cn } from "@/lib/utils";

export interface CardSortAction {
  cardId: string;
  previousCardId: string | null;
  nextCardId: string | null;
}

interface SortableCardsProps {
  columnId: string;
  onCardDropped: (action: CardSortAction) => void;
  /** Cards that do not count as neighbours of the dragged one are skipped. */
  canBeNeighbours?: (cardId: string, draggedCardId: string) => boolean;
  children?: React.ReactNode;
}

interface DraggedOver {
  lineY: number | null;
  isFromOtherColumn: boolean;
}

/** A column of `DraggableCard`s where a card can be dropped at any place. */
export const SortableCards: React.FC<SortableCardsProps> = ({
  columnId,
  onCardDropped,
  canBeNeighbours,
  children,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [draggedOver, setDraggedOver] = useState<DraggedOver | null>(null);

  useEffect(() => {
    const element = ref.current;

    invariant(element);

    const getSlot = (draggedCardId: string, { clientY }: Input) => {
      const columnTop = element.getBoundingClientRect().top;
      const cards = Array.from(
        element.querySelectorAll<HTMLElement>("[data-draggable-card-id]"),
      ).flatMap((card) => {
        const id = card.dataset.draggableCardId;
        if (!id) return [];
        if (
          id !== draggedCardId &&
          canBeNeighbours?.(id, draggedCardId) === false
        )
          return [];
        const { top, bottom } = card.getBoundingClientRect();
        return [{ id, top: top - columnTop, bottom: bottom - columnTop }];
      });
      return findDropSlot(cards, draggedCardId, clientY - columnTop);
    };

    const showSlot = (source: ElementDragPayload, input: Input) => {
      if (!isCard(source.data)) return;
      const lineY = getSlot(source.data.cardId, input)?.lineY ?? null;
      const isFromOtherColumn = source.data.columnId !== columnId;
      setDraggedOver((shown) =>
        shown?.isFromOtherColumn === isFromOtherColumn && shown.lineY === lineY
          ? shown
          : { lineY, isFromOtherColumn },
      );
    };

    return dropTargetForElements({
      element,
      canDrop: ({ source }) => isCard(source.data),
      onDragEnter: ({ source, location }) =>
        showSlot(source, location.current.input),
      onDrag: ({ source, location }) =>
        showSlot(source, location.current.input),
      onDragLeave: () => setDraggedOver(null),
      onDrop: ({ source, location }) => {
        setDraggedOver(null);
        if (!isCard(source.data)) return;
        const { cardId } = source.data;
        const slot = getSlot(cardId, location.current.input);
        if (!slot) return;
        onCardDropped({
          cardId,
          previousCardId: slot.previousCardId,
          nextCardId: slot.nextCardId,
        });
      },
    });
  }, [columnId, onCardDropped, canBeNeighbours]);

  const lineY = draggedOver?.lineY ?? null;

  return (
    <div
      ref={ref}
      className={cn(
        "relative flex flex-col gap-2 pb-[90px] rounded-2xl min-h-[300px] h-full",
        draggedOver?.isFromOtherColumn && "ring-2 ring-primary",
      )}
    >
      {children}
      {lineY !== null && (
        <div
          className={"pointer-events-none absolute inset-x-0 z-10"}
          style={{ top: lineY }}
          data-testid="drop-line"
        >
          <DropIndicator edge={"top"} type={"terminal-no-bleed"} />
        </div>
      )}
    </div>
  );
};
