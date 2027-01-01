import { HandshakeIcon } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { EmptyState } from "@/components/molecules/empty_state/EmptyState";
import { TeamCard } from "@/components/molecules/team_retro_list/TeamCard";
import { AnimatedBackground } from "@/components/organisms/animated_background/AnimatedBackground";
import Navbar from "@/components/organisms/navbar/Navbar";
import { Button } from "@/components/ui/button";
import { useUser } from "@/context/user/UserContext.hook";
import { useReflectionCardStore } from "@/store/useReflectionCardStore";
import { ReceivedInvites } from "@/views/home/ReceivedInvites";
import { ReflectionCardsShelf } from "@/views/retro_active/components/toolbox/ReflectionCardsShelf";

export const HomeView: React.FC = () => {
  const { user } = useUser();
  const { fetchReflectionCards } = useReflectionCardStore();
  const [reflectionCardsShelfTeamId, setReflectionCardsShelfTeamId] =
    useState<string>();

  const onOpenReflectionCardsShelf = (teamId: string) => {
    fetchReflectionCards(teamId);
    setReflectionCardsShelfTeamId(teamId);
  };

  return (
    <>
      <Navbar />
      <AnimatedBackground
        contentClassName={"flex w-full max-w-6xl justify-center"}
      >
        {user?.teams?.length === 0 && (
          <div
            className={"flex w-full flex-col items-center gap-4 px-3 sm:px-6"}
          >
            <ReceivedInvites className={"mt-6 sm:mt-8"} />
            <NoTeamsState />
          </div>
        )}

        {user?.teams?.length !== 0 && (
          <div
            className={"flex w-full flex-col gap-4 px-3 py-6 sm:px-6 sm:py-8"}
          >
            <ReceivedInvites />
            {user?.teams?.map((team) => (
              <TeamCard
                key={team.id}
                teamId={team.id}
                teamName={team.name}
                openReflectionCardsShelfClick={() => {
                  onOpenReflectionCardsShelf(team.id);
                }}
              />
            ))}
          </div>
        )}
      </AnimatedBackground>

      {reflectionCardsShelfTeamId && (
        <ReflectionCardsShelf
          teamId={reflectionCardsShelfTeamId}
          onDismiss={() => setReflectionCardsShelfTeamId(undefined)}
        />
      )}
    </>
  );
};

const NoTeamsState: React.FC = () => {
  const { t } = useTranslation("team");
  const navigate = useNavigate();

  return (
    <EmptyState
      className={"m-8"}
      illustration={"radio"}
      title={t("home.emptyTitle")}
      description={t("home.emptyDescription")}
      action={
        <Button onClick={() => navigate("/team/create")}>
          <HandshakeIcon />
          {t("home.createTeam")}
        </Button>
      }
    />
  );
};
