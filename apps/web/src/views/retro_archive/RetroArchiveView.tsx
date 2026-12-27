import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useParams } from "react-router";
import type { RetroResponse } from "shared/model/retro/retro.response";
import { RetroService } from "@/api/Retro.service";
import { EmptyState } from "@/components/molecules/empty_state/EmptyState";
import {
  PageCard,
  PageCardContent,
  PageCardHeader,
} from "@/components/molecules/page_card/PageCard";
import Navbar from "@/components/organisms/navbar/Navbar";
import { ResponsivePageLayout } from "@/components/organisms/responsive_page_layout/ResponsivePageLayout";
import { useTeam } from "@/hooks/useTeamRole";
import type { CassetteColor } from "@/views/retro_archive/components/Cassette";
import { RetroTape } from "@/views/retro_archive/components/RetroTape";

const tapeColors: CassetteColor[] = ["teal", "mustard", "tangerine"];

export const RetroArchiveView = () => {
  const { t } = useTranslation("archive");
  const { teamId } = useParams<{ teamId: string }>();
  const team = useTeam(teamId ?? "");
  const [retros, setRetros] = useState<RetroResponse[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!teamId) return;

    RetroService.getRetrosByTeamId(teamId)
      .then((retros) => {
        setRetros(retros);
      })
      .catch(console.log)
      .finally(() => setIsLoaded(true));
  }, [teamId]);

  if (!teamId || !team) {
    return <Navigate to={"/"} />;
  }

  return (
    <>
      <Navbar />
      <ResponsivePageLayout>
        <PageCard className="max-w-6xl">
          <PageCardHeader className={"text-2xl"} data-testid="archive-header">
            {t("title")}
            {team ? ` · ${team.name}` : ""}
          </PageCardHeader>

          {isLoaded && retros.length === 0 && (
            <PageCardContent className={"flex justify-center"}>
              <EmptyState
                data-testid="archive-empty"
                className={"shadow-none"}
                illustration={"crate"}
                title={t("empty.title")}
                description={t("empty.description")}
              />
            </PageCardContent>
          )}

          {retros.length > 0 && (
            <PageCardContent
              className={
                "grid h-full grid-cols-1 gap-4 scrollbar sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
              }
            >
              {retros.map((retro, index) => (
                <RetroTape
                  key={retro.id}
                  retro={retro}
                  // Counted from the oldest, so a new retro never recolours the shelf.
                  color={
                    tapeColors[(retros.length - 1 - index) % tapeColors.length]
                  }
                />
              ))}
            </PageCardContent>
          )}
        </PageCard>
      </ResponsivePageLayout>
    </>
  );
};
