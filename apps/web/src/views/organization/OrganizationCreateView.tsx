import type React from "react";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router";
import type { OrganizationRequest } from "shared/model/organization/organization.request";
import { toast } from "sonner";
import { OrganizationService } from "@/api/Organization.service";
import {
  PageCard,
  PageCardContent,
  PageCardHeader,
} from "@/components/molecules/page_card/PageCard";
import { OrganizationForm } from "@/components/organisms/forms/OrganizationForm";
import Navbar from "@/components/organisms/navbar/Navbar";
import { ResponsivePageLayout } from "@/components/organisms/responsive_page_layout/ResponsivePageLayout";
import { useUser } from "@/context/user/UserContext.hook";
import { showError } from "@/lib/showError";

export const OrganizationCreateView: React.FC = () => {
  const { t } = useTranslation(["organization", "common"]);
  const { user, refreshUser } = useUser();

  // Also where the user goes after creating one.
  if (user?.organization) return <Navigate to={"/organization"} replace />;
  if (!user?.can_create_organization) return <Navigate to={"/"} replace />;

  const onSubmit = async (request: OrganizationRequest) => {
    await OrganizationService.createOrganization(request);
    toast.success(t("create.done"));
    await refreshUser();
  };

  return (
    <>
      <Navbar />

      <ResponsivePageLayout>
        <PageCard className="max-w-2xl">
          <PageCardHeader>{t("create.title")}</PageCardHeader>
          <PageCardContent className={"gap-4"}>
            <p className={"m-0 text-muted-foreground"}>
              {t("create.description")}
            </p>
            <OrganizationForm
              submitLabel={t("create.submit")}
              onSubmit={onSubmit}
              onError={() =>
                showError("organization_create", t("common:error"))
              }
            />
          </PageCardContent>
        </PageCard>
      </ResponsivePageLayout>
    </>
  );
};
