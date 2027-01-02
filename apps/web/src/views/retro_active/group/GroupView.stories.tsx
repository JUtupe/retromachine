import type { Meta, StoryObj } from "@storybook/react-vite";
import { domMax, LazyMotion } from "motion/react";
import {
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { CardSuggestion } from "shared/model/retro/retroRoom.interface";
import type { CardMoveAction } from "@/components/molecules/dragndrop/dragndrop";
import { RetroContext } from "@/context/retro/RetroContext.context";
import { useSuggestions } from "@/context/retro/useSuggestions";
import { ToolboxSimilarCards } from "@/views/retro_active/components/toolbox/ToolboxSimilarCards";
import { GroupView } from "./GroupView";

const AUTHORS = ["Ola", "Jan", "Ewa", "Piotr"];
const TEXTS = {
  bad: [
    "CI trwa 40 minut",
    "Za dużo spotkań",
    "PRki wiszą po 3 dni",
    "Pipeline znowu muli",
    "Wolne code review",
    "Pół dnia czekania na builda",
  ],
  good: [
    "Release poszedł gładko",
    "Fajna współpraca",
    "Nowy ekspres do kawy",
    "Wdrożenie bez problemów",
  ],
};
const COLUMNS = [
  { id: "bad", name: "Co poszło źle" },
  { id: "good", name: "Co poszło dobrze" },
].map((column) => ({
  ...column,
  description: "",
  teamCardsAmount: 0,
  isWriting: false,
}));
const CARDS = Object.entries(TEXTS).flatMap(([columnId, texts]) =>
  texts.map((text, index) => ({
    id: `${columnId}-${index}`,
    text,
    columnId,
    authorId: AUTHORS[index % AUTHORS.length],
    parentCardId: null as string | null,
  })),
);
const SUGGESTIONS: CardSuggestion[] = [
  { id: "ci", cardIds: ["bad-0", "bad-3", "bad-5"] },
  { id: "review", cardIds: ["bad-2", "bad-4"] },
  { id: "release", cardIds: ["good-0", "good-3"] },
];

/** A room without a server: enough to look at the suggestions. */
const Room = ({ children }: { children: ReactNode }) => {
  const context = useContext(RetroContext);
  const [cards, setCards] = useState(CARDS);
  const [all, setAll] = useState<CardSuggestion[]>([]);
  const { receiveSuggestions, ...shown } = useSuggestions();

  useEffect(() => receiveSuggestions(all), [receiveSuggestions, all]);

  const remove = (id: string) => setAll(all.filter((it) => it.id !== id));
  /** Takes the card out of its suggestion and puts it into another, if any. */
  const moveToSuggestion = useCallback(
    (cardId: string, suggestionId?: string) =>
      setAll((all) =>
        all
          .map(({ id, cardIds }) => ({
            id,
            cardIds: [
              ...cardIds.filter((it) => it !== cardId),
              ...(id === suggestionId ? [cardId] : []),
            ],
          }))
          .filter(({ cardIds }) => cardIds.length > 1),
      ),
    [],
  );
  // The columns keep the first function they get, so it must not change.
  const moveCard = useCallback(
    ({ cardId, targetType, targetId }: CardMoveAction) => {
      setCards((cards) => [
        ...cards.filter((it) => it.id !== cardId),
        ...cards
          .filter((it) => it.id === cardId)
          .map((card) =>
            targetType === "card"
              ? { ...card, parentCardId: targetId }
              : { ...card, parentCardId: null, columnId: targetId },
          ),
      ]);
      moveToSuggestion(cardId);
    },
    [moveToSuggestion],
  );

  return (
    <RetroContext.Provider
      value={{
        ...context,
        ...shown,
        columns: COLUMNS,
        cards,
        roomState: "group",
        teamUsers: AUTHORS.map((nick) => ({
          id: nick,
          nick,
          avatar_link: "",
          email: "",
        })) as never,
        suggestGroups: () => setAll(SUGGESTIONS),
        clearSuggestions: () => setAll([]),
        rejectSuggestion: remove,
        addCardToSuggestion: (suggestionId, cardId) =>
          moveToSuggestion(cardId, suggestionId),
        moveCard,
        acceptSuggestion: (id) => {
          const [leader, ...rest] =
            all.find((it) => it.id === id)?.cardIds ?? [];
          setCards(
            cards.map((card) =>
              rest.includes(card.id) ? { ...card, parentCardId: leader } : card,
            ),
          );
          remove(id);
        },
      }}
    >
      {children}
    </RetroContext.Provider>
  );
};

const meta = {
  title: "retro/group/GroupView",
  component: GroupView,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      // The slot machine loads the same features in the app.
      <LazyMotion features={domMax}>
        <Room>
          <Story />
          <div className="fixed bottom-2 left-1/2 h-16 w-24 -translate-x-1/2">
            <ToolboxSimilarCards />
          </div>
        </Room>
      </LazyMotion>
    ),
  ],
} satisfies Meta<typeof GroupView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Press the button, then drag the cards in and out. */
export const Suggestions: Story = {};
