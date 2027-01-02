import { monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import React from "react";
import type { UserResponse } from "shared/model/user/user.response";
import { CardMotionContext } from "@/components/molecules/card_motion/CardMotion.context";
import {
  getNewMoves,
  getShifts,
  MOVE_DURATION,
  type Places,
  type Point,
  type RecentMove,
} from "@/components/molecules/card_motion/movement";

interface CardMotionProps {
  moves: RecentMove[];
  teamUsers: UserResponse[];
  children?: React.ReactNode;
}

const ITEM = "[data-sortable-id]";
const CARD = "[data-card-id]";

const getElements = (root: HTMLElement) => {
  const items = new Map<string, HTMLElement>();
  const cards = new Map<string, HTMLElement>();
  for (const item of root.querySelectorAll<HTMLElement>(ITEM)) {
    items.set(item.dataset.sortableId ?? "", item);
    for (const card of item.querySelectorAll<HTMLElement>(CARD)) {
      cards.set(card.dataset.cardId ?? "", card);
    }
  }
  return { items, cards };
};

type Elements = ReturnType<typeof getElements>;

const getPlaces = ({ items, cards }: Elements): Places => {
  const read = (elements: Map<string, HTMLElement>) =>
    new Map(
      Array.from(elements, ([id, element]): [string, Point] => {
        const { left, top } = element.getBoundingClientRect();
        return [id, { x: left, y: top }];
      }),
    );
  return { items: read(items), cards: read(cards) };
};

/**
 * Around the columns of `SortableItem`s: when somebody else moves a card, it
 * goes to its new place instead of jumping there, and so do the others which
 * make room for it. `SortableItem` shows who moved it.
 *
 * It is a class because only `getSnapshotBeforeUpdate` can read where the
 * cards are right before they change.
 */
export class CardMotion extends React.Component<CardMotionProps> {
  private readonly root = React.createRef<HTMLDivElement>();
  private animations: Animation[] = [];
  private isDragging = false;
  private stopMonitoring?: () => void;

  componentDidMount() {
    this.stopMonitoring = monitorForElements({
      onDragStart: () => {
        this.isDragging = true;
        // The places for the dragged card are where the others really are.
        this.stopAnimations();
      },
      onDrop: () => {
        this.isDragging = false;
      },
    });
  }

  getSnapshotBeforeUpdate({ moves }: CardMotionProps): Places | null {
    const root = this.root.current;
    const isStill =
      this.isDragging ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return root && !isStill && getNewMoves(moves, this.props.moves).length > 0
      ? getPlaces(getElements(root))
      : null;
  }

  componentDidUpdate(
    { moves }: CardMotionProps,
    _state: unknown,
    before: Places | null,
  ) {
    const root = this.root.current;
    if (!root || !before) return;

    // Those still on their way go on from where they are.
    this.stopAnimations();
    const elements = getElements(root);
    const getItem = (cardId: string) =>
      elements.cards.get(cardId)?.closest<HTMLElement>(ITEM);
    const shifts = getShifts(
      before,
      getPlaces(elements),
      (cardId) => getItem(cardId)?.dataset.sortableId,
    );

    // Above the cards that it passes, and under the mark of its item.
    const raised = new Map<HTMLElement | null | undefined, number>();
    for (const { cardId } of getNewMoves(moves, this.props.moves)) {
      raised.set(elements.cards.get(cardId), 1).set(getItem(cardId), 5);
    }
    for (const kind of ["items", "cards"] as const) {
      for (const [id, element] of elements[kind]) {
        const shift = shifts[kind].get(id);
        const zIndex = raised.get(element);
        if (shift || zIndex) this.animate(element, shift, zIndex);
      }
    }
  }

  componentWillUnmount() {
    this.stopMonitoring?.();
    this.stopAnimations();
  }

  private animate(
    element: HTMLElement,
    shift: Point | undefined,
    zIndex: number | "auto" = "auto",
  ) {
    const animation = element.animate(
      [
        {
          transform: `translate(${shift?.x ?? 0}px, ${shift?.y ?? 0}px)`,
          zIndex,
        },
        { transform: "none", zIndex },
      ],
      { duration: MOVE_DURATION, easing: "cubic-bezier(.3, 0, .1, 1)" },
    );
    this.animations.push(animation);
  }

  private stopAnimations() {
    for (const animation of this.animations) animation.cancel();
    this.animations = [];
  }

  render() {
    const { moves, teamUsers, children } = this.props;
    return (
      <CardMotionContext value={{ moves, teamUsers }}>
        <div ref={this.root} className={"contents"}>
          {children}
        </div>
      </CardMotionContext>
    );
  }
}
