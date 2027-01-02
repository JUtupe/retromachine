import { combine } from "@atlaskit/pragmatic-drag-and-drop/combine";
import {
  dropTargetForElements,
  type ElementDragPayload,
  monitorForElements,
} from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import type {
  DragLocation,
  DragLocationHistory,
} from "@atlaskit/pragmatic-drag-and-drop/types";
import type React from "react";
import { useLayoutEffect, useRef, useState } from "react";
import invariant from "tiny-invariant";
import { isCard } from "@/components/molecules/dragndrop/dragndrop";
import { SortLayoutContext } from "@/components/molecules/dragndrop/SortLayout.context";
import {
  type DraggedItem,
  type DropTarget,
  findDropTarget,
  getHomeIndex,
  getNeighbours,
  getSortLayout,
  ITEM_GAP,
  type ItemBox,
  isSameLayout,
  type SortLayout,
} from "@/components/molecules/dragndrop/sortLayout";

export interface CardSortAction {
  cardId: string;
  previousId: string | null;
  nextId: string | null;
}

export interface CardStackAction {
  cardId: string;
  targetId: string;
}

interface SortableCardsProps {
  onCardDropped: (action: CardSortAction) => void;
  /** Without it a card can only be dropped between the others. */
  onCardStacked?: (action: CardStackAction) => void;
  /**
   * For a column shown in sections: lower ones are above the others, and a
   * card can be dropped only between the items of its own section.
   */
  getSection?: (cardId: string) => number;
  children?: React.ReactNode;
}

interface Drag {
  item: DraggedItem;
  location: DragLocation;
  /** The gap that is open in this column. */
  gapIndex: number | null;
}

/** See `ItemBox.edge`. */
const NO_STACKING_EDGE = 0.5;
const STACKING_EDGE = 0.25;

const oneSection = () => 0;

const getDraggedItem = (
  { data, element }: ElementDragPayload,
  getSection: (cardId: string) => number,
): DraggedItem => {
  invariant(isCard(data));
  const { cardId, parentCardId } = data;
  const item = element.closest<HTMLElement>("[data-sortable-id]");
  const moved = item?.dataset.sortableId === cardId ? item : element;
  return {
    id: cardId,
    height: moved.getBoundingClientRect().height,
    section: getSection(cardId),
    parentId: parentCardId,
  };
};

/** Under what else the column shows, such as the form of a new card. */
const getEmptyTop = (content: HTMLElement) => {
  const last = content.lastElementChild;
  return last instanceof HTMLElement
    ? last.offsetTop + last.offsetHeight + ITEM_GAP
    : 0;
};

/**
 * A column of `SortableItem`s where a card can be dropped at any place. The
 * items make room for the dragged card while it is held over them.
 */
export const SortableCards: React.FC<SortableCardsProps> = ({
  onCardDropped,
  onCardStacked,
  getSection = oneSection,
  children,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [layout, setLayout] = useState<SortLayout | null>(null);

  // `children` are here for the cards that others add, move or delete during
  // the drag: the gap has to fit the new ones before they show.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  useLayoutEffect(() => {
    const element = ref.current;
    const content = contentRef.current;

    invariant(element);
    invariant(content);

    /** Reads the layout: `offsetTop` does not count the shifts of the items. */
    const getItemBoxes = ({ parentId }: DraggedItem): ItemBox[] =>
      Array.from(
        content.querySelectorAll<HTMLElement>("[data-sortable-id]"),
      ).flatMap(({ dataset, offsetTop, offsetHeight }) => {
        const id = dataset.sortableId;
        if (!id) return [];
        // A card stays in its group until it is dragged out of it.
        const stackingEdge = id === parentId ? 0 : STACKING_EDGE;
        return [
          {
            id,
            top: offsetTop,
            bottom: offsetTop + offsetHeight,
            section: getSection(id),
            edge: onCardStacked ? stackingEdge : NO_STACKING_EDGE,
          },
        ];
      });

    const findTarget = (
      items: ItemBox[],
      { item, location, gapIndex }: Drag,
    ): DropTarget => {
      const target = location.dropTargets[0]?.element;
      if (target === element) {
        const top = element.getBoundingClientRect().top;
        return findDropTarget(
          items,
          item,
          location.input.clientY - top,
          gapIndex,
        );
      }
      // Dropped outside of the board, the card goes back where it was.
      return {
        gapIndex: target ? null : getHomeIndex(items, item.id),
        onItemId: null,
      };
    };

    const showTarget = (current: Drag) => {
      const items = getItemBoxes(current.item);
      const target = findTarget(items, current);
      current.gapIndex = target.gapIndex;
      const next = getSortLayout(
        items,
        current.item,
        target,
        getEmptyTop(content),
      );
      setLayout((shown) => (isSameLayout(shown, next) ? shown : next));
      return { items, ...target };
    };

    const startDrag = (
      source: ElementDragPayload,
      location: DragLocation,
    ): Drag => {
      const item = getDraggedItem(source, getSection);
      const gapIndex = getHomeIndex(getItemBoxes(item), item.id);
      return { item, location, gapIndex };
    };

    const onMove = ({
      source,
      location,
    }: {
      source: ElementDragPayload;
      location: DragLocationHistory;
    }) => {
      drag.current ??= startDrag(source, location.current);
      drag.current.location = location.current;
      return { item: drag.current.item, ...showTarget(drag.current) };
    };

    if (drag.current) showTarget(drag.current);

    return combine(
      dropTargetForElements({
        element,
        canDrop: ({ source }) => isCard(source.data),
        // Between the columns and over their headers the gap stays open, so the
        // cards do not jump on the way, and the card lands where it shows.
        getIsSticky: () => true,
      }),
      monitorForElements({
        canMonitor: ({ source }) => isCard(source.data),
        onDragStart: onMove,
        onDropTargetChange: onMove,
        onDrag: onMove,
        onDrop: (event) => {
          const { item, items, gapIndex, onItemId } = onMove(event);
          drag.current = null;
          // In one render with the new order, so nothing moves on the drop.
          setLayout(null);

          if (onItemId !== null) {
            if (onItemId !== item.parentId) {
              onCardStacked?.({ cardId: item.id, targetId: onItemId });
            }
            return;
          }
          const neighbours =
            gapIndex !== null && getNeighbours(items, item, gapIndex);
          if (neighbours) onCardDropped({ cardId: item.id, ...neighbours });
        },
      }),
    );
  }, [onCardDropped, onCardStacked, getSection, children]);

  return (
    <div ref={ref} className={"relative min-h-[300px] h-full"}>
      {layout?.gap && (
        <div
          className={
            "pointer-events-none absolute inset-x-0 top-0 rounded-2xl border-2 border-dashed border-input bg-muted"
          }
          style={{
            height: layout.gap.height,
            transform: `translateY(${layout.gap.top}px)`,
          }}
          data-testid="drop-gap"
        />
      )}
      <div ref={contentRef} className={"flex flex-col gap-2 pb-[90px]"}>
        <SortLayoutContext value={layout}>{children}</SortLayoutContext>
      </div>
    </div>
  );
};
