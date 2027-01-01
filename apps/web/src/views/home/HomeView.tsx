import { Building2Icon, HandshakeIcon } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import type { UserWithTeamsResponse } from "shared/model/user/user.response";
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
  const { t } = useTranslation("organization");
  const { user } = useUser();
  const { fetchReflectionCards } = useReflectionCardStore();
  const [reflectionCardsShelfTeamId, setReflectionCardsShelfTeamId] =
    useState<string>();

  const onOpenReflectionCardsShelf = (teamId: string) => {
    fetchReflectionCards(teamId);
    setReflectionCardsShelfTeamId(teamId);
  };

  const teams = user?.teams ?? [];
  const organizationTeams = teams.filter((team) => team.organization_id);
  const otherTeams = teams.filter((team) => !team.organization_id);
  const ownedTeamsCount = teams.filter(({ role }) => role === "OWNER").length;

  const renderTeam = (team: UserWithTeamsResponse["teams"][number]) => (
    <TeamCard
      key={team.id}
      teamId={team.id}
      teamName={team.name}
      openReflectionCardsShelfClick={() => {
        onOpenReflectionCardsShelf(team.id);
      }}
    />
  );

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
            {organizationTeams.map(renderTeam)}
            {organizationTeams.length < teams.length && user?.organization && (
              <h2
                className={
                  "m-0 mt-2 self-start rounded-full border border-border bg-card px-3 py-0.5 font-semibold"
                }
              >
                {t("home.outside")}
              </h2>
            )}
            {otherTeams.map(renderTeam)}
            {ownedTeamsCount > 1 && user?.can_create_organization && (
              <OrganizationPromo />
            )}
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

const OrganizationPromo: React.FC = () => {
  const { t } = useTranslation("organization");
  const navigate = useNavigate();

  return (
    <section
      aria-labelledby={"organization-promo"}
      className={
        "flex flex-col gap-3 rounded-xl border-2 border-border bg-card p-4 shadow-md sm:flex-row sm:items-center sm:justify-between sm:p-5"
      }
    >
      <div>
        <h2 id={"organization-promo"} className={"m-0 text-lg font-semibold"}>
          {t("home.promoTitle")}
        </h2>
        <p className={"m-0 text-muted-foreground"}>
          {t("home.promoDescription")}
        </p>
      </div>
      <Button onClick={() => navigate("/organization/create")}>
        <Building2Icon aria-hidden />
        {t("create.title")}
      </Button>
    </section>
  );
};
