import type React from "react";
import { useTranslation } from "react-i18next";
import type { CardUser } from "@/components/molecules/card/Card";
import { GroupLabel } from "@/components/molecules/dragndrop/GroupLabel";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";
import { cn } from "@/lib/utils";

const MAX_AUTHORS = 3;

export interface DragPreviewCard {
  id: string;
  text: string;
  /** Like in `CardAuthor`: `undefined` is unassigned, `null` hides the author. */
  author?: CardUser | null;
}

/**
 * The browser takes the picture of the preview right after it is rendered, and
 * `AvatarImage` shows the picture only after a load event. A plain image that
 * is already on the page is painted at once; otherwise the initials stay.
 */
const PreviewAvatar: React.FC<{ author?: CardUser }> = ({ author }) => (
  <UserAvatar size={"sm"} name={author?.name}>
    {author?.avatar && (
      <img
        src={author.avatar}
        alt=""
        decoding="sync"
        className={"absolute inset-0 size-full rounded-full object-cover"}
      />
    )}
  </UserAvatar>
);

const SingleCard: React.FC<{ card: DragPreviewCard }> = ({ card }) => {
  const { t } = useTranslation("common");

  return (
    <div
      className={
        "flex flex-col gap-2.5 rounded-xl border border-input bg-note p-3 text-note-foreground shadow-sm"
      }
    >
      <span className={"word-break line-clamp-4 whitespace-pre-line text-sm"}>
        {card.text}
      </span>
      {card.author !== null && (
        <div className={"flex items-center gap-2"}>
          <PreviewAvatar author={card.author} />
          <span className={"truncate text-sm"}>
            {card.author ? card.author.name : t("unassigned")}
          </span>
        </div>
      )}
    </div>
  );
};

const CardStack: React.FC<{ cards: DragPreviewCard[] }> = ({ cards }) => {
  const authors = [
    ...new Map(
      cards.flatMap(({ author }) => (author ? [[author.id, author]] : [])),
    ).values(),
  ];
  const hiddenAuthors = authors.length - MAX_AUTHORS;
  const hasThirdCard = cards.length > 2;

  return (
    <div className={"flex flex-col"}>
      <div
        className={
          "relative z-20 flex flex-col gap-2 rounded-xl border border-input bg-note p-3 text-note-foreground"
        }
      >
        <GroupLabel count={cards.length} />
        <span className={"word-break line-clamp-3 whitespace-pre-line text-sm"}>
          {cards[0].text}
        </span>
        <div className={"flex items-center gap-1"}>
          {authors.slice(0, MAX_AUTHORS).map((author) => (
            <PreviewAvatar key={author.id} author={author} />
          ))}
          {hiddenAuthors > 0 && (
            <span className={"ml-0.5 text-xs text-muted-foreground"}>
              +{hiddenAuthors}
            </span>
          )}
        </div>
      </div>

      {/* The edges of the cards under the first one. */}
      <div
        className={cn(
          "relative z-10 mx-2 -mt-3 h-5 rounded-b-xl border border-input bg-card",
          !hasThirdCard && "shadow-sm",
        )}
      />
      {hasThirdCard && (
        <div
          className={
            "mx-4 -mt-3 h-5 rounded-b-xl border border-input bg-muted shadow-sm"
          }
        />
      )}
    </div>
  );
};

/**
 * What follows the pointer while `cards` are dragged: a card, or a stack when
 * a whole group moves.
 *
 * Windows fades native previews wider or taller than 280px, so the width is
 * fixed and the text is cut. The padding leaves room for the shadow, which the
 * browser would cut off at the edge of the preview.
 */
export const CardDragPreview: React.FC<{ cards: DragPreviewCard[] }> = ({
  cards,
}) => (
  <div className={"w-62 px-1 pt-1 pb-2"} data-testid="card-drag-preview">
    {cards.length > 1 ? (
      <CardStack cards={cards} />
    ) : (
      <SingleCard card={cards[0]} />
    )}
  </div>
);
