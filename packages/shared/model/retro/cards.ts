import type {
  AddCardToCardCommand,
  MoveCardToColumnCommand,
} from "./retro.commands";
import type { Card } from "./retroRoom.interface";
import { getTopics } from "./topics";

/**
 * Moving cards while they are grouped. The order of topics is the order of
 * their leading cards in the room. The API decides; the web app counts the same
 * way to show the move at once. Both functions return `null` when there is
 * nothing to change.
 */

/**
 * Moves a card with its whole topic, or takes it out of the topic it is not
 * leading. It goes between the topics the user saw above and below it. Somebody
 * else may have moved one of them in the meantime, and then the other one
 * counts. Without any of them it goes to the end.
 */
export const moveCardToColumn = (
  cards: Card[],
  {
    cardId,
    columnId,
    previousTopicId = null,
    nextTopicId = null,
  }: MoveCardToColumnCommand,
): Card[] | null => {
  const card = cards.find(({ id }) => id === cardId);
  if (!card) return null;

  const rest = cards
    .filter(({ id }) => id !== cardId)
    .map((it) => (it.parentCardId === cardId ? { ...it, columnId } : it));
  const topicIds = getTopics(rest)
    .filter(({ cards: [leading] }) => leading.columnId === columnId)
    .map(({ id }) => id);
  const findTopic = (topicId: string | null) =>
    topicId !== null && topicIds.includes(topicId)
      ? rest.findIndex(({ id }) => id === topicId)
      : -1;

  const previous = findTopic(previousTopicId);
  const next = findTopic(nextTopicId);
  const index =
    previous !== -1 ? previous + 1 : next !== -1 ? next : rest.length;
  return [
    ...rest.slice(0, index),
    { ...card, columnId, parentCardId: null },
    ...rest.slice(index),
  ];
};

/** Puts a card, with the topic it leads, into another topic. */
export const addCardToCard = (
  cards: Card[],
  { cardId, parentCardId }: AddCardToCardCommand,
): Card[] | null => {
  const card = cards.find(({ id }) => id === cardId);
  const parent = cards.find(({ id }) => id === parentCardId);
  if (
    !card ||
    !parent ||
    cardId === parentCardId ||
    card.parentCardId === parentCardId ||
    parent.parentCardId !== null
  ) {
    return null;
  }

  const join = (it: Card): Card => ({
    ...it,
    parentCardId,
    columnId: parent.columnId,
  });
  const followers = cards.filter((it) => it.parentCardId === cardId);
  return [
    ...cards
      .filter((it) => it.parentCardId !== cardId)
      .map((it) => (it.id === cardId ? join(it) : it)),
    ...followers.map(join),
  ];
};
