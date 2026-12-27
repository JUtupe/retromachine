import { TrashIcon } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Card as RetroCard } from "shared/model/retro/retroRoom.interface";
import { getTopics, rankTopics, type Topic } from "shared/model/retro/topics";
import {
  Card,
  CardActions,
  CardAuthor,
  CardContent,
} from "@/components/molecules/card/Card";
import { CardGroup } from "@/components/molecules/dragndrop/CardGroup";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Textarea } from "@/components/ui/textarea";
import { useRetro } from "@/context/retro/RetroContext.hook";
import { useUser } from "@/context/user/UserContext.hook";

export const DiscussView = () => {
  const { cards, votes, discussionCardId } = useRetro();

  const topics = useMemo(
    () => rankTopics(getTopics(cards, votes)),
    [cards, votes],
  );
  const topicIndex = topics.findIndex((topic) => topic.id === discussionCardId);
  const discussedTopic = topics[topicIndex];

  return (
    <SidebarProvider
      className={"h-full"}
      style={{ "--sidebar-width": "20rem" } as React.CSSProperties}
    >
      <InAMomentSection upcoming={topics.slice(topicIndex + 1)} />

      {discussedTopic && (
        <CurrentlyDiscussedTopicSection
          topic={discussedTopic}
          topicNumber={topicIndex + 1}
          topicCount={topics.length}
        />
      )}
    </SidebarProvider>
  );
};

const InAMomentSection: React.FC<{ upcoming: Topic<RetroCard>[] }> = ({
  upcoming,
}) => {
  const { t } = useTranslation("retro");
  const { teamUsers } = useRetro();

  return (
    <Sidebar
      variant="floating"
      collapsible={"offcanvas"}
      className={"mt-[70px] h-[calc(100%-70px-100px)]"}
    >
      <SidebarHeader>
        <span className={"text-xl overflow-hidden line-clamp-1"}>
          {t("discuss.upcoming")}
        </span>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className={"flex flex-col gap-2"}>
          {upcoming.length === 0 && (
            <p
              data-testid="upcoming-empty"
              className={
                "m-0 rounded-xl border-2 border-dashed border-border p-4 text-center text-sm text-muted-foreground"
              }
            >
              {t("discuss.upcomingEmpty")}
            </p>
          )}
          {upcoming.map((topic) => {
            return (
              <CardGroup
                columnId={"next"}
                key={`${topic.id}-in-a-moment`}
                parentCardId={topic.id}
              >
                {topic.cards.map((card, index) => {
                  const author = teamUsers.find(
                    (user) => user.id === card.authorId,
                  );

                  return (
                    <Card
                      id={card.id}
                      key={`${card.id}-in-a-moment`}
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
                          <div className={"flex justify-center grow w-8"}>
                            <span className={"self-center"}>
                              {topic.votes.length}
                            </span>
                          </div>
                        </CardActions>
                      )}
                    </Card>
                  );
                })}
              </CardGroup>
            );
          })}
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
};

const CurrentlyDiscussedTopicSection: React.FC<{
  topic: Topic<RetroCard>;
  topicNumber: number;
  topicCount: number;
}> = ({ topic, topicNumber, topicCount }) => {
  const { t } = useTranslation(["retro", "common"]);
  const { teamUsers } = useRetro();
  const { user } = useUser();

  const hasVotedOnTopic = topic.votes.some((vote) => vote.voterId === user?.id);

  return (
    <div
      className={
        "pt-4 px-4 gap-4 flex min-w-0 flex-col grow overflow-y-auto scrollbar pb-25"
      }
    >
      <div
        className={"mx-auto flex w-full max-w-3xl flex-row items-center gap-2"}
      >
        <SidebarTrigger variant={"default"} />
        <span
          className={
            "text-sm font-semibold uppercase tracking-wide text-muted-foreground"
          }
        >
          {t("discuss.current")}
        </span>
        <span
          className={"ml-auto font-mono text-sm text-muted-foreground"}
          data-testid="topic-number"
        >
          {t("discuss.topicNumber", { number: topicNumber, total: topicCount })}
        </span>
      </div>

      <div
        data-card-id={topic.id}
        className={
          "mx-auto flex w-full max-w-3xl flex-col rounded-2xl border-2 border-accent bg-note text-note-foreground shadow-md"
        }
      >
        <ul
          className={"m-0 flex list-none flex-col divide-y divide-border p-0"}
        >
          {topic.cards.map((card) => {
            const author = teamUsers.find((u) => u.id === card.authorId);

            return (
              <li
                key={card.id}
                className={"flex items-start gap-3 px-4 py-3 sm:px-5"}
              >
                <UserAvatar
                  size={"sm"}
                  className={"shrink-0"}
                  avatarUrl={author?.avatar_link}
                  name={author?.nick}
                />
                <p
                  className={
                    "m-0 min-w-0 text-base leading-snug wrap-break-word whitespace-pre-line sm:text-lg"
                  }
                >
                  {card.text}
                </p>
              </li>
            );
          })}
        </ul>

        <div
          className={
            "flex flex-wrap items-center justify-end gap-2 border-t border-border px-4 py-2 sm:px-5"
          }
        >
          {hasVotedOnTopic && <Badge>{t("discuss.voted")}</Badge>}
          <span
            className={"font-mono text-sm font-semibold text-muted-foreground"}
          >
            {t("common:votes", { count: topic.votes.length })}
          </span>
        </div>
      </div>

      <ActionPointsSection />
    </div>
  );
};

const ActionPointsSection: React.FC = () => {
  const { t } = useTranslation("retro");
  const {
    teamUsers,
    activeUsers,
    createTask,
    deleteTask,
    updateTask,
    setCreatingTask,
    tasks,
    discussionCardId,
  } = useRetro();
  const { user } = useUser();
  const [value, setValue] = useState("");

  const usersWritingTasks = useMemo(() => {
    const socketUsers = activeUsers.filter((user) => user.isCreatingTask);

    return teamUsers.filter((teamUser) => {
      return socketUsers.some(
        (socketUser) => socketUser.userId === teamUser.id,
      );
    });
  }, [activeUsers, teamUsers]);

  useEffect(() => {
    const onStopWriting = () => {
      setCreatingTask(false);
    };

    const isCurrentlyCreatingTask = activeUsers.find(
      (u) => u.userId === user?.id,
    )?.isCreatingTask;

    if (value !== "" && !isCurrentlyCreatingTask) {
      setCreatingTask(true);
    }
    const timeout = setTimeout(onStopWriting, 3000);

    return () => {
      clearTimeout(timeout);
    };
  }, [value]);

  return (
    <section
      aria-labelledby={"action-points-title"}
      data-testid="action-points"
      className={"mx-auto flex w-full max-w-3xl flex-col gap-3"}
    >
      <div className={"flex items-center gap-2"}>
        <h2 id={"action-points-title"} className={"m-0 text-xl font-semibold"}>
          {t("discuss.actionPoints")}
        </h2>
        <div className={"flex min-h-6 gap-1 px-1"} aria-live="polite">
          {usersWritingTasks.slice(0, 8).map((user) => (
            <UserAvatar
              key={user.id}
              size={"sm"}
              className={"animate-bounce"}
              avatarUrl={user.avatar_link}
              name={user.nick}
            />
          ))}
        </div>
      </div>

      <Textarea
        value={value}
        className={"resize-none min-h-20"}
        onChange={(event) => setValue(event.target.value)}
        placeholder={t("discuss.newActionPoint")}
        aria-label={t("discuss.newActionPointLabel")}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !!user) {
            e.preventDefault();
            createTask(value, user.id);
            setValue("");
          }
        }}
      />

      <div className={"grid grid-cols-1 gap-2 sm:grid-cols-2"}>
        {tasks
          ?.filter(
            (actionPoint) => actionPoint.parentCardId === discussionCardId,
          )
          .map((actionPoint) => {
            const author = teamUsers.find(
              (teamUser) => teamUser.id === actionPoint.ownerId,
            );

            return (
              <Card id={actionPoint.id} key={actionPoint.id}>
                <CardContent
                  text={actionPoint.description}
                  editable
                  onSave={(text) => {
                    updateTask(actionPoint.id, author?.id ?? null, text);
                  }}
                />
                <CardAuthor
                  author={
                    author
                      ? {
                          avatar: author.avatar_link,
                          name: author.nick,
                          id: author.id,
                        }
                      : undefined
                  }
                  teamUsers={teamUsers.map((user) => ({
                    id: user.id,
                    name: user.nick,
                    avatar: user.avatar_link,
                  }))}
                  editable
                  onUserChange={(ownerId) => {
                    updateTask(
                      actionPoint.id,
                      ownerId,
                      actionPoint.description,
                    );
                  }}
                />
                <CardActions>
                  <Button
                    size={"icon"}
                    variant={"destructive"}
                    aria-label={t("discuss.deleteActionPoint")}
                    data-testid="card-delete"
                    onClick={() => deleteTask(actionPoint.id)}
                  >
                    <TrashIcon className={"size-4"} />
                  </Button>
                </CardActions>
              </Card>
            );
          })}
      </div>
    </section>
  );
};
