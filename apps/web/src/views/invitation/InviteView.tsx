import { AxiosError } from "axios";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate, useParams } from "react-router";
import type { InvitedTeamResponse } from "shared/model/team/team.response";
import { toast } from "sonner";
import { trackEvent } from "@/analytics/analytics";
import { RetroService } from "@/api/Retro.service";
import { TeamService } from "@/api/Team.service";
import { OrganizationLogo } from "@/components/molecules/organization_logo/OrganizationLogo";
import { AnimatedBackground } from "@/components/organisms/animated_background/AnimatedBackground";
import Navbar from "@/components/organisms/navbar/Navbar";
import { Button } from "@/components/ui/button";
import { useUser } from "@/context/user/UserContext.hook";
import { i18n } from "@/i18n";
import { showError } from "@/lib/showError";

export const InviteView: React.FC = () => {
  const { t } = useTranslation(["auth", "common", "organization"]);
  const { user, logout, refreshUser } = useUser();
  const { inviteKey } = useParams<{ inviteKey: string }>();
  const navigate = useNavigate();
  const [team, setTeam] = useState<InvitedTeamResponse>();

  useEffect(() => {
    if (!inviteKey) {
      return;
    }

    TeamService.getTeamByInviteKey(inviteKey)
      .then((team) => {
        setTeam(team);
      })
      .catch((e) => {
        if ((e as AxiosError)?.response?.status === 400) {
          toast.error(i18n.t("auth:invite.alreadyMember"));
        } else {
          trackEvent("error_shown", { error: "invite_open" });
          navigate("/404");
        }
      });
  }, [inviteKey, navigate]);

  if (!inviteKey) {
    return <Navigate to={"/"} />;
  }

  const ownOrganization = user?.organization;
  const isBlocked =
    ownOrganization &&
    team?.organization_id &&
    team.organization_id !== ownOrganization.id;

  const onJoinTeamPress = () => {
    if (!inviteKey || !team) return;

    TeamService.acceptTeamInvite(inviteKey)
      // The team may have brought the user to an organization.
      .then(refreshUser)
      .then(() => {
        trackEvent("team_joined");
        RetroService.getRetrosByTeamId(team.id)
          .then((teamRetros) => {
            const activeRetro = teamRetros.find((retro) => retro.is_running);

            if (activeRetro) {
              navigate(`/retro/${activeRetro.id}`);
            } else {
              navigate(`/team/${team.id}/board`);
            }
          })
          .catch(() => {
            navigate("/");
          });
      })
      .catch(() => {
        showError("invite_join", t("invite.joinError"));
      });
  };

  return (
    <>
      <Navbar />

      <AnimatedBackground>
        <section
          className={
            "m-4 flex w-full max-w-md flex-col overflow-hidden rounded-2xl border-2 border-walnut-deep bg-card shadow-md"
          }
          aria-labelledby={"invite-title"}
        >
          <div className={"bg-walnut px-5 py-4 text-secondary-foreground"}>
            <h1 id={"invite-title"} className={"m-0 text-lg font-semibold"}>
              {t("invite.title")}
            </h1>
          </div>

          <div className={"flex flex-col items-center gap-4 p-6 text-center"}>
            {team === undefined && (
              <span className={"text-muted-foreground"}>
                {t("common:loading")}
              </span>
            )}
            {team?.organization_name && (
              <OrganizationLogo
                name={team.organization_name}
                logoId={team.organization_logo_id}
                className={"size-16 text-2xl"}
              />
            )}
            {team && isBlocked && (
              <>
                <p className={"m-0 text-3xl font-semibold wrap-anywhere"}>
                  {team.name}
                </p>
                <p
                  className={"m-0 wrap-anywhere"}
                  data-testid={"invite-blocked"}
                >
                  {t("organization:invite.blocked", {
                    invited: team.organization_name ?? "",
                    own: ownOrganization.name,
                  })}
                </p>
                {/* Signing in again leads back to this invitation. */}
                <Button
                  size={"lg"}
                  className={"h-11 w-full text-base"}
                  onClick={() => void logout()}
                >
                  {t("organization:invite.switchAccount")}
                </Button>
                <Button
                  size={"lg"}
                  variant={"outline"}
                  className={"h-11 w-full text-base"}
                  onClick={() => navigate("/")}
                >
                  {t("organization:invite.backHome")}
                </Button>
              </>
            )}
            {team && !isBlocked && (
              <>
                <p className={"m-0"}>{t("invite.joining")}</p>
                <p className={"m-0 text-3xl font-semibold"}>{team.name}</p>
                <p className={"m-0 text-sm text-muted-foreground"}>
                  {t("invite.description")}
                </p>
                {team.organization_name && !ownOrganization && (
                  <p className={"m-0 text-sm wrap-anywhere"}>
                    {t("organization:invite.joins", {
                      name: team.organization_name,
                    })}
                  </p>
                )}

                <Button
                  size={"lg"}
                  className={"h-11 w-full text-base"}
                  onClick={onJoinTeamPress}
                  data-testid={"join-team-button"}
                >
                  {t("invite.join")}
                </Button>
              </>
            )}
          </div>
        </section>
      </AnimatedBackground>
    </>
  );
};
