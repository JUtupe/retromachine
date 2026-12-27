import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { getTopics } from "shared/model/retro/topics";
import {
  Card,
  CardActions,
  CardAuthor,
  CardContent,
} from "@/components/molecules/card/Card";
import CardVotesCounter from "@/components/molecules/card/CardVotesCounter";
import { Column } from "@/components/molecules/column/Column";
import { ColumnTabs } from "@/components/molecules/column_tabs/ColumnTabs";
import { CardGroup } from "@/components/molecules/dragndrop/CardGroup";
import { useRetro } from "@/context/retro/RetroContext.hook";
import { useUser } from "@/context/user/UserContext.hook";
import { cn } from "@/lib/utils";

export const VoteView = () => {
  const { t } = useTranslation("retro");
  const { columns, cards, teamUsers, votes, maxVotes, addVote, removeVote } =
    useRetro();
  const { user } = useUser();
  const topics = useMemo(() => getTopics(cards, votes), [cards, votes]);

  const votesLeft =
    maxVotes - votes.filter((vote) => user?.id === vote.voterId).length;

  return (
    <div className={"flex h-full flex-col"}>
      <div
        className={
          "m-0 mx-2 mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border-2 border-dashed border-accent bg-note px-3 py-2 text-sm"
        }
        data-testid="vote-pool"
      >
        <span>{t("vote.pool")}</span>
        <span aria-hidden className={"flex gap-1"}>
          {Array.from({ length: maxVotes }, (_, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: decorative dots
              key={i}
              className={cn(
                "size-4 rounded-full border-2",
                i < votesLeft
                  ? "border-accent bg-accent"
                  : "border-border border-dashed",
              )}
            />
          ))}
        </span>
        <span className={"font-mono font-semibold"}>
          {votesLeft}/{maxVotes}
        </span>
        <span className={"text-muted-foreground"}>{t("vote.hint")}</span>
      </div>
      <ColumnTabs columns={columns}>
        {columns?.map((column) => {
          return (
            <Column
              className={"pb-22"}
              key={column.id}
              columnData={{
                name: column.name,
                description: column.description,
              }}
            >
              <div className="flex flex-col gap-2">
                {topics
                  .filter((topic) => topic.cards[0].columnId === column.id)
                  .map((topic) => {
                    const userVotes = topic.votes.filter(
                      (vote) => user?.id === vote.voterId,
                    ).length;

                    return (
                      <CardGroup
                        key={topic.id}
                        columnId={column.id}
                        parentCardId={topic.id}
                      >
                        {topic.cards.map((card, index) => {
                          const author = teamUsers.find(
                            (user) => user.id === card.authorId,
                          );

                          return (
                            <Card
                              id={card.id}
                              key={card.id}
                              style={{ marginTop: index === 0 ? 0 : -80 }}
                            >
                              <CardContent text={card.text} />
                              <CardAuthor
                                author={{
                                  avatar: author?.avatar_link || "",
                                  name: author?.nick || "",
                                  id: card.authorId,
                                }}
                              />
                              {topic.cards.length === index + 1 && (
                                <CardActions>
                                  <CardVotesCounter
                                    className={"h-full"}
                                    canIncrement={votesLeft > 0}
                                    count={userVotes}
                                    onIncrement={() => {
                                      addVote(card.id);
                                    }}
                                    onDecrement={() => {
                                      removeVote(card.id);
                                    }}
                                  />
                                </CardActions>
                              )}
                            </Card>
                          );
                        })}
                      </CardGroup>
                    );
                  })}
              </div>
            </Column>
          );
        })}
      </ColumnTabs>
    </div>
  );
};
