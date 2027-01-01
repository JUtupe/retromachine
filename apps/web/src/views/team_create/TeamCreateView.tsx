import type React from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import type { Language } from "shared/model/language";
import type { TeamRequest } from "shared/model/team/team.request";
import { toast } from "sonner";
import { trackEvent } from "@/analytics/analytics";
import { TeamService } from "@/api/Team.service";
import { PageCard } from "@/components/molecules/page_card/PageCard";
import { TeamForm } from "@/components/organisms/forms/TeamForm";
import Navbar from "@/components/organisms/navbar/Navbar";
import { ResponsivePageLayout } from "@/components/organisms/responsive_page_layout/ResponsivePageLayout";
import { useUser } from "@/context/user/UserContext.hook";
import { showError } from "@/lib/showError";

export const TeamCreateView: React.FC = () => {
  const { t, i18n } = useTranslation(["team", "common"]);
  const { refreshUser } = useUser();
  const navigate = useNavigate();

  const onSubmit = (team: TeamRequest) => {
    TeamService.createTeam({ ...team, language: i18n.language as Language })
      .then(() => {
        trackEvent("team_created");
        refreshUser().then(() => {
          navigate("/");
        });
      })
      .then(() => {
        toast.success(t("toasts.created"));
      })
      .catch((e) => {
        console.log(e);
        showError("team_create", t("common:error"));
      });
  };

  return (
    <>
      <Navbar />

      <ResponsivePageLayout>
        <PageCard className="max-w-2xl">
          <TeamForm onSubmit={onSubmit} team={null} />
        </PageCard>
      </ResponsivePageLayout>
    </>
  );
};
