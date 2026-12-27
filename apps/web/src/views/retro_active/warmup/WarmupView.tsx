import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useRetro } from "@/context/retro/RetroContext.hook";
import { useUser } from "@/context/user/UserContext.hook";
import { useTeamRole } from "@/hooks/useTeamRole";
import { WarmupGuide } from "./WarmupGuide";
import { WarmupTv } from "./WarmupTv";

export function WarmupView() {
  const { t } = useTranslation("warmup");
  const {
    teamId,
    teamUsers,
    activeUsers,
    warmup,
    startWarmupDraw,
    startWarmupGame,
    toggleWarmupSkip,
    sendWarmupProgress,
    subscribeToWarmupProgress,
    getServerTime,
  } = useRetro();
  const { user } = useUser();
  const { isAdmin } = useTeamRole(teamId ?? "");
  const myId = user?.id ?? null;

  const getPerson = useCallback(
    (userId: string) => {
      const teamUser = teamUsers.find(({ id }) => id === userId);
      const activeUser = activeUsers.find((item) => item.userId === userId);
      return {
        name: userId === myId ? t("me") : (teamUser?.nick ?? t("someone")),
        avatarUrl: teamUser?.avatar_link ?? activeUser?.avatar_link ?? null,
      };
    },
    [teamUsers, activeUsers, myId, t],
  );

  if (!warmup) return null;

  return (
    <div className="mx-auto grid w-full max-w-[106rem] gap-5 p-4 pb-32 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
      <h1 className="sr-only">{t("title")}</h1>
      {/* The whole screen has to fit between the header and the toolbar. */}
      <div className="mx-auto w-full max-w-[max(20rem,calc((100dvh-15rem)*4/3+11rem))]">
        <WarmupTv
          warmup={warmup}
          isAdmin={isAdmin}
          myId={myId}
          presentCount={activeUsers.length}
          teamCount={teamUsers.length}
          getPerson={getPerson}
          getServerTime={getServerTime}
          onDraw={startWarmupDraw}
          onStart={startWarmupGame}
          onProgress={sendWarmupProgress}
          subscribeToProgress={subscribeToWarmupProgress}
        />
      </div>
      <WarmupGuide
        warmup={warmup}
        myId={myId}
        getPerson={getPerson}
        onToggleSkip={toggleWarmupSkip}
      />
    </div>
  );
}
