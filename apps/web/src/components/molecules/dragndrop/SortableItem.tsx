import type React from "react";
import { useContext } from "react";
import { MovedByMark } from "@/components/molecules/card_motion/MovedByMark";
import { SortLayoutContext } from "@/components/molecules/dragndrop/SortLayout.context";
import { cn } from "@/lib/utils";

interface SortableItemProps {
  /** The id of the `DraggableCard` that moves the whole item. */
  id: string;
  /** All the cards in it, when there are more. */
  cardIds?: string[];
  children?: React.ReactNode;
}

/** What makes room for a dragged card in `SortableCards`. */
export const SortableItem: React.FC<SortableItemProps> = ({
  id,
  cardIds = [id],
  children,
}) => {
  const layout = useContext(SortLayoutContext);
  const shift = layout?.shifts.get(id);

  return (
    <div
      data-sortable-id={id}
      style={shift ? { transform: `translateY(${shift}px)` } : undefined}
      className={cn(
        "relative rounded-2xl",
        // Only during a drag: after the drop the items are already in place.
        layout && "transition-transform duration-150 ease-out",
        // `SortableCards` shows the gap where it would land instead.
        layout?.draggedId === id && "invisible",
        layout?.highlightedId === id && "ring-2 ring-primary",
      )}
    >
      {children}
      <MovedByMark cardIds={cardIds} />
    </div>
  );
};
