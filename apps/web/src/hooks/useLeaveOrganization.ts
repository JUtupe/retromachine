import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import {
  getOrganizationConflict,
  OrganizationService,
} from "@/api/Organization.service";
import { useConfirm } from "@/context/confirm/ConfirmContext.hook";
import { useUser } from "@/context/user/UserContext.hook";
import { showError } from "@/lib/showError";

/** Asks the user and takes them out of their organization and its teams. */
export const useLeaveOrganization = () => {
  const { t } = useTranslation(["organization", "common"]);
  const { user, refreshUser } = useUser();
  const { showConfirm } = useConfirm();
  const navigate = useNavigate();

  const leave = async (organizationId: string, userId: string) => {
    try {
      await OrganizationService.removeMember(organizationId, userId);
    } catch (error) {
      const isLastOwner =
        getOrganizationConflict(error)?.error === "last_owner";
      showError(
        "organization_leave",
        isLastOwner ? t("leaving.lastOwner") : t("common:error"),
      );
      return;
    }
    await refreshUser();
    toast.success(t("leaving.done"));
    navigate("/");
  };

  return () => {
    const organization = user?.organization;
    if (!organization) return;

    showConfirm({
      title: t("leaving.question", { name: organization.name }),
      content: t("leaving.warning"),
      onConfirmed: () => void leave(organization.id, user.id),
    });
  };
};
