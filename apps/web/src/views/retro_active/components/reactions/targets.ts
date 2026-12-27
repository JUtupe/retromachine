import type { ReactionTarget } from "shared/model/retro/reactions";
import {
  type Box,
  getCenter,
  getPartOf,
  getPointIn,
  type Point,
} from "./geometry";

const CARD = "data-card-id";
const USER = "data-reaction-user";
const SCREEN = "data-reaction-screen";
const AIMED = "data-reaction-aimed";
const WHEEL = "data-reaction-wheel";
const FLOOR = "data-reaction-floor";

/** Marks the avatar of a person as something to throw at. */
export const reactionUserProps = (userId: string | undefined) => ({
  [USER]: userId,
});

/** Marks the part of the page that everyone shares, whatever its size. */
export const reactionScreenProps = { [SCREEN]: "" };

/** Marks the wheel, which is over the page but is not a part of it. */
export const reactionWheelProps = { [WHEEL]: "" };

const isOnWheel = (element: Element | null) =>
  Boolean(element?.closest(`[${WHEEL}]`));

/** Marks the bar at the bottom: nothing is thrown below its upper edge. */
export const reactionFloorProps = { [FLOOR]: "" };

export const getFloor = () =>
  document.querySelector(`[${FLOOR}]`)?.getBoundingClientRect().top ??
  window.innerHeight;

export const getScreen = () =>
  document.querySelector<HTMLElement>(`[${SCREEN}]`);

const isShown = ({ width, height }: Box) => width > 0 && height > 0;

const findShown = (attribute: string, value: string) => {
  const elements = document.querySelectorAll<HTMLElement>(
    `[${attribute}="${CSS.escape(value)}"]`,
  );
  return (
    [...elements].find((it) => isShown(it.getBoundingClientRect())) ?? null
  );
};

/** Null on narrow screens, which show only my own avatar. */
export const findAvatar = (userId: string) => findShown(USER, userId);

const findElement = (target: ReactionTarget) => {
  switch (target.type) {
    case "card":
      return findShown(CARD, target.cardId);
    case "user":
      return findAvatar(target.userId);
    case "screen":
      return getScreen();
  }
};

/** False e.g. for a card that has been removed in the meantime. */
export const isPresent = (target: ReactionTarget) =>
  findElement(target) !== null;

export interface Landing {
  target: ReactionTarget;
  /** A card or an avatar, which can be shaken; not the whole screen. */
  element: HTMLElement | null;
  /** Changes when the page is scrolled; null when the thing has gone. */
  getPoint: () => Point | null;
}

/** Finds the thing from somebody's throw on my screen. */
export const locate = (target: ReactionTarget): Landing => {
  const element = findElement(target);
  // E.g. a card in a column that a phone does not show now.
  if (!element) {
    const place = { type: "screen", x: 0.5, y: 0.25 } as const;
    return {
      target: place,
      element: null,
      getPoint: () => {
        const screen = getScreen()?.getBoundingClientRect();
        return screen ? getPointIn(screen, place.x, place.y) : null;
      },
    };
  }

  return {
    target,
    element: target.type === "screen" ? null : element,
    getPoint: () => {
      const box = element.getBoundingClientRect();
      if (!element.isConnected || !isShown(box)) return null;
      return target.type === "user"
        ? getCenter(box)
        : getPointIn(box, target.x, target.y);
    },
  };
};

/** Over the page, and neither on the wheel nor below the page. */
export const isInTheOpen = ({ x, y }: Point) =>
  y < getFloor() && !isOnWheel(document.elementFromPoint(x, y));

/** What is at this point under the wheel, in a form that suits everyone. */
export const findTarget = (point: Point): ReactionTarget | null => {
  const hit = document
    .elementsFromPoint(point.x, point.y)
    .find((element) => !isOnWheel(element))
    ?.closest<HTMLElement>(`[${CARD}], [${USER}]`);
  const userId = hit?.getAttribute(USER);
  if (userId) return { type: "user", userId };

  const cardId = hit?.getAttribute(CARD);
  if (hit && cardId) {
    const { x, y } = getPartOf(hit.getBoundingClientRect(), point);
    return { type: "card", cardId, x, y };
  }

  const screen = getScreen();
  if (!screen) return null;
  const { x, y } = getPartOf(screen.getBoundingClientRect(), point);
  return { type: "screen", x, y };
};

/** Something to hit for those who only click: the topic, or any card. */
export const pickTarget = (
  discussionCardId: string | null,
): ReactionTarget | null => {
  const screen = getScreen();
  if (!screen) return null;
  const area = screen.getBoundingClientRect();
  const isInView = (element: Element) => {
    const { x, y } = getCenter(element.getBoundingClientRect());
    return (
      x > area.left &&
      x < area.left + area.width &&
      y > area.top &&
      y < area.top + area.height * 0.75
    );
  };

  const topic = discussionCardId && findShown(CARD, discussionCardId);
  const cards = topic
    ? [topic]
    : [...screen.querySelectorAll(`[${CARD}]`)].filter(isInView);
  const card = cards[Math.floor(Math.random() * cards.length)];
  const x = 0.3 + Math.random() * 0.5;
  const y = 0.25 + Math.random() * 0.5;
  const cardId = card?.getAttribute(CARD);
  return cardId
    ? { type: "card", cardId, x, y }
    : { type: "screen", x, y: y * 0.6 };
};

/** Shows what the thing in the hand would hit; null stops showing. */
export const markAimed = (target: ReactionTarget | null) => {
  for (const element of document.querySelectorAll(`[${AIMED}]`)) {
    element.removeAttribute(AIMED);
  }
  if (target) locate(target).element?.setAttribute(AIMED, "");
};
