import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router";
import type { OrganizationRequest } from "shared/model/organization/organization.request";
import type {
  OrganizationTeamResponse,
  UserOrganizationResponse,
} from "shared/model/organization/organization.response";
import type {
  UserInTeamResponse,
  UserWithTeamsResponse,
} from "shared/model/user/user.response";
import { toast } from "sonner";
import { OrganizationService } from "@/api/Organization.service";
import { DangerZone } from "@/components/molecules/danger_zone/DangerZone";
import {
  PageCard,
  PageCardContent,
  PageCardHeader,
} from "@/components/molecules/page_card/PageCard";
import { OrganizationForm } from "@/components/organisms/forms/OrganizationForm";
import Navbar from "@/components/organisms/navbar/Navbar";
import { ResponsivePageLayout } from "@/components/organisms/responsive_page_layout/ResponsivePageLayout";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useConfirm } from "@/context/confirm/ConfirmContext.hook";
import { useUser } from "@/context/user/UserContext.hook";
import { useLeaveOrganization } from "@/hooks/useLeaveOrganization";
import { i18n } from "@/i18n";
import { showError } from "@/lib/showError";
import { OrganizationLogoField } from "@/views/organization/components/OrganizationLogoField";
import { OrganizationMembers } from "@/views/organization/components/OrganizationMembers";
import { OrganizationTeams } from "@/views/organization/components/OrganizationTeams";

export const OrganizationView: React.FC = () => {
  const { t } = useTranslation("organization");
  const { user } = useUser();
  const organization = user?.organization;

  // Also where the user goes after leaving or deleting the organization.
  if (!organization || organization.role === "USER") {
    return <Navigate to={"/"} replace />;
  }

  return (
    <>
      <Navbar />

      <ResponsivePageLayout>
        <PageCard className="max-w-2xl">
          <PageCardHeader>{t("settings.title")}</PageCardHeader>
          <PageCardContent className={"gap-6"}>
            <OrganizationSettings
              key={organization.id}
              user={user}
              organization={organization}
            />
          </PageCardContent>
        </PageCard>
      </ResponsivePageLayout>
    </>
  );
};

interface OrganizationSettingsProps {
  user: UserWithTeamsResponse;
  organization: UserOrganizationResponse;
}

const OrganizationSettings: React.FC<OrganizationSettingsProps> = ({
  user,
  organization,
}) => {
  const { t } = useTranslation(["organization", "common"]);
  const { refreshUser } = useUser();
  const { showConfirm } = useConfirm();
  const onLeave = useLeaveOrganization();
  const { members, teams, reload } = useOrganizationData(organization.id);

  const isOwner = organization.role === "OWNER";
  const canLeave =
    !isOwner ||
    members?.some(({ id, role }) => role === "OWNER" && id !== user.id);

  const onSave = async (request: OrganizationRequest) => {
    await OrganizationService.editOrganization(organization.id, request);
    toast.success(t("settings.saved"));
    await refreshUser();
  };

  const onDelete = () =>
    showConfirm({
      title: t("deletion.question", { name: organization.name }),
      content: t("deletion.warning"),
      onConfirmed: () => {
        OrganizationService.deleteOrganization(organization.id)
          .then(() => {
            toast.success(t("deletion.done"));
            return refreshUser();
          })
          .catch(() => showError("organization_delete", t("common:error")));
      },
    });

  return (
    <>
      <OrganizationLogoField
        organization={organization}
        onChanged={refreshUser}
      />

      <OrganizationForm
        organization={organization}
        submitLabel={t("common:save")}
        onSubmit={onSave}
        onError={() => showError("organization_save", t("common:error"))}
      />

      {members && teams ? (
        <>
          <OrganizationMembers
            organizationId={organization.id}
            currentUserId={user.id}
            currentUserRole={organization.role}
            members={members}
            onChanged={reload}
          />
          <OrganizationTeams user={user} teams={teams} onChanged={reload} />
        </>
      ) : (
        <div className={"flex justify-center"}>
          <Spinner className={"size-10"} />
        </div>
      )}

      {canLeave && (
        <DangerZone title={t("leaving.title")} hint={t("leaving.warning")}>
          <Button
            data-testid={"leave-organization"}
            variant={"destructive"}
            onClick={onLeave}
          >
            {t("leaving.title")}
          </Button>
        </DangerZone>
      )}
      {isOwner && (
        <DangerZone title={t("deletion.title")} hint={t("deletion.hint")}>
          <Button
            data-testid={"delete-organization"}
            variant={"destructive"}
            onClick={onDelete}
          >
            {t("deletion.title")}
          </Button>
        </DangerZone>
      )}
    </>
  );
};

/** Undefined until the first load; a failed reload keeps the old lists. */
const useOrganizationData = (organizationId: string) => {
  const [data, setData] = useState<{
    members?: UserInTeamResponse[];
    teams?: OrganizationTeamResponse[];
  }>({});

  const reload = useCallback(async () => {
    try {
      const [members, teams] = await Promise.all([
        OrganizationService.getMembers(organizationId),
        OrganizationService.getTeams(organizationId),
      ]);
      setData({ members, teams });
    } catch {
      showError("organization_open", i18n.t("organization:settings.loadError"));
    }
  }, [organizationId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...data, reload };
};
