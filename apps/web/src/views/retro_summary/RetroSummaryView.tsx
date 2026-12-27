import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import type { RetroDetailsResponse } from "shared/model/retro/retro.response";
import { RetroService } from "@/api/Retro.service";
import {
  PageCard,
  PageCardContent,
  PageCardHeader,
} from "@/components/molecules/page_card/PageCard";
import Navbar from "@/components/organisms/navbar/Navbar";
import { ResponsivePageLayout } from "@/components/organisms/responsive_page_layout/ResponsivePageLayout";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useTeam } from "@/hooks/useTeamRole";
import { ActionPointsSection } from "./components/ActionPointsSection";
import { AttendanceSection } from "./components/AttendanceSection";
import { ColumnsSection } from "./components/ColumnsSection";

export const RetroSummaryView = () => {
  const { t } = useTranslation(["archive", "common"]);
  const { retroId } = useParams<{ retroId: string }>();
  const [retro, setRetro] = useState<RetroDetailsResponse | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const team = useTeam(retro?.team_id ?? "");

  useEffect(() => {
    if (!retroId) return;

    RetroService.getRetroByRetroId(retroId)
      .then(setRetro)
      .catch((error) => {
        console.log(error);
        setHasFailed(true);
      });
  }, [retroId]);

  return (
    <>
      <Navbar />

      <ResponsivePageLayout>
        <PageCard className="max-w-6xl">
          <PageCardHeader className={"flex flex-wrap items-baseline gap-x-3"}>
            <span data-testid="summary-header">
              {t("summary.title", {
                date: retro
                  ? dayjs(retro.date).format(t("common:dateFormat"))
                  : "",
              })}
            </span>
            {team && (
              <span className={"text-base font-normal opacity-85"}>
                {team.name}
              </span>
            )}
          </PageCardHeader>

          <PageCardContent className={"gap-8"}>
            {retro ? (
              <RetroSummary retro={retro} />
            ) : hasFailed ? (
              <p className={"m-0 text-center"}>{t("summary.loadError")}</p>
            ) : (
              <Spinner className={"size-10 self-center"} />
            )}
          </PageCardContent>
        </PageCard>
      </ResponsivePageLayout>
    </>
  );
};

const RetroSummary = ({ retro }: { retro: RetroDetailsResponse }) => {
  const { t } = useTranslation("archive");
  const navigate = useNavigate();
  const { archive } = retro;

  if (!archive) {
    return (
      <div className={"flex flex-col items-center gap-4"}>
        <p className={"m-0"}>{t("summary.stillRunning")}</p>
        <Button onClick={() => navigate(`/retro/${retro.id}/reflection`)}>
          {t("summary.join")}
        </Button>
      </div>
    );
  }

  const { attendance, columns } =
    archive.source === "snapshot" ? archive : { attendance: null, columns: [] };

  return (
    <>
      <AttendanceSection attendance={attendance} columns={columns} />

      <ActionPointsSection
        source={archive.source}
        actionPoints={archive.actionPoints}
      />

      {archive.source === "snapshot" && <ColumnsSection columns={columns} />}

      <Button
        className={"self-end"}
        onClick={() => navigate(`/team/${retro.team_id}/board`)}
      >
        {t("summary.backToBoard")}
      </Button>
    </>
  );
};
