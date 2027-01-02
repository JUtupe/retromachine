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
  CARD_GAP,
  type CardBox,
  type DraggedCard,
  findGapIndex,
  getHomeIndex,
  getNeighbours,
  getSortLayout,
  isSameLayout,
  type SortLayout,
} from "@/components/molecules/dragndrop/sortLayout";

export interface CardSortAction {
  cardId: string;
  previousCardId: string | null;
  nextCardId: string | null;
}

interface SortableCardsProps {
  onCardDropped: (action: CardSortAction) => void;
  /**
   * For a column shown in sections: lower ones are above the others, and a
   * card can be dropped only among the cards of its own section.
   */
  getSection?: (cardId: string) => number;
  children?: React.ReactNode;
}

interface Drag {
  card: DraggedCard;
  location: DragLocation;
  /** The gap that is open in this column. */
  gapIndex: number | null;
}

const oneSection = () => 0;

/** Reads the layout: `offsetTop` does not count the shifts of the cards. */
const getCardBoxes = (
  column: HTMLElement,
  getSection: (cardId: string) => number,
): CardBox[] =>
  Array.from(
    column.querySelectorAll<HTMLElement>("[data-draggable-card-id]"),
  ).flatMap(({ dataset, offsetTop, offsetHeight }) => {
    const id = dataset.draggableCardId;
    return id
      ? [
          {
            id,
            top: offsetTop,
            bottom: offsetTop + offsetHeight,
            section: getSection(id),
          },
        ]
      : [];
  });

/** Under what else the column shows, such as the form of a new card. */
const getEmptyTop = (content: HTMLElement) => {
  const last = content.lastElementChild;
  return last instanceof HTMLElement
    ? last.offsetTop + last.offsetHeight + CARD_GAP
    : 0;
};

/**
 * A column of `DraggableCard`s where a card can be dropped at any place. The
 * cards make room for the dragged one while it is held over them.
 */
export const SortableCards: React.FC<SortableCardsProps> = ({
  onCardDropped,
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

    const showGap = (current: Drag) => {
      const { card, location } = current;
      const cards = getCardBoxes(content, getSection);
      const target = location.dropTargets[0]?.element;
      if (target === element) {
        const pointerY =
          location.input.clientY - element.getBoundingClientRect().top;
        current.gapIndex = findGapIndex(
          cards,
          card,
          pointerY,
          current.gapIndex,
        );
      } else {
        // Dropped outside of the board, the card goes back where it was.
        current.gapIndex = target ? null : getHomeIndex(cards, card.id);
      }

      const next = getSortLayout(
        cards,
        card,
        current.gapIndex,
        getEmptyTop(content),
      );
      setLayout((shown) => (isSameLayout(shown, next) ? shown : next));
      return current.gapIndex === null
        ? null
        : getNeighbours(cards, card, current.gapIndex);
    };

    const onMove = ({
      source,
      location,
    }: {
      source: ElementDragPayload;
      location: DragLocationHistory;
    }) => {
      if (!isCard(source.data)) return null;
      const { cardId } = source.data;
      drag.current ??= {
        card: {
          id: cardId,
          height: source.element.getBoundingClientRect().height,
          section: getSection(cardId),
        },
        location: location.current,
        gapIndex: getHomeIndex(getCardBoxes(content, getSection), cardId),
      };
      drag.current.location = location.current;
      return showGap(drag.current);
    };

    if (drag.current) showGap(drag.current);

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
          const cardId = drag.current?.card.id;
          const neighbours = onMove(event);
          drag.current = null;
          // In one render with the new order, so nothing moves on the drop.
          setLayout(null);
          if (cardId && neighbours) onCardDropped({ cardId, ...neighbours });
        },
      }),
    );
  }, [onCardDropped, getSection, children]);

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
