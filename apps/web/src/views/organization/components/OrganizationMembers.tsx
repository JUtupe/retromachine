import { XIcon } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import type { UserInTeamResponse } from "shared/model/user/user.response";
import type { UserRole } from "shared/model/user/user.role";
import { toast } from "sonner";
import {
  getOrganizationConflict,
  OrganizationService,
} from "@/api/Organization.service";
import { RoleSelect } from "@/components/molecules/role_select/RoleSelect";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/context/confirm/ConfirmContext.hook";
import { hasHigherRole } from "@/lib/roles";
import { showError } from "@/lib/showError";

interface OrganizationMembersProps {
  organizationId: string;
  currentUserId: string;
  currentUserRole: UserRole;
  members: UserInTeamResponse[];
  onChanged: () => Promise<void>;
}

export const OrganizationMembers: React.FC<OrganizationMembersProps> = ({
  organizationId,
  currentUserId,
  currentUserRole,
  members,
  onChanged,
}) => {
  const { t } = useTranslation("organization");
  const { showConfirm } = useConfirm();

  const change = async (
    send: () => Promise<void>,
    message: string,
  ): Promise<boolean> => {
    try {
      await send();
      return true;
    } catch (error) {
      const isLastOwner =
        getOrganizationConflict(error)?.error === "last_owner";
      showError(
        "organization_members",
        isLastOwner ? t("leaving.lastOwner") : message,
      );
      return false;
    } finally {
      await onChanged();
    }
  };

  const onRemove = ({ id, nick }: UserInTeamResponse) =>
    showConfirm({
      title: t("members.removeQuestion", { name: nick }),
      content: t("members.removeWarning"),
      onConfirmed: async () => {
        const removed = await change(
          () => OrganizationService.removeMember(organizationId, id),
          t("members.removeError"),
        );
        if (removed) toast.success(t("members.removed", { name: nick }));
      },
    });

  return (
    <section aria-labelledby={"organization-members"}>
      <h2 id={"organization-members"} className={"font-semibold"}>
        {t("members.title", { count: members.length })}
      </h2>
      <ul className={"m-0 flex list-none flex-col divide-y divide-border p-0"}>
        {members.map((member) => {
          const isCurrentUser = member.id === currentUserId;
          const canManage =
            !isCurrentUser && !hasHigherRole(currentUserRole, member.role);

          return (
            <li
              key={member.id}
              data-testid={"organization-member"}
              data-email={member.email}
              className={"flex flex-wrap items-center gap-2.5 py-2"}
            >
              <UserAvatar avatarUrl={member.avatar_link} name={member.nick} />
              <div className={"min-w-0 flex-1 basis-40"}>
                <p className={"m-0 font-medium wrap-anywhere"}>
                  {isCurrentUser
                    ? t("members.you", { name: member.nick })
                    : member.nick}
                </p>
                <p
                  className={"m-0 text-sm text-muted-foreground wrap-anywhere"}
                >
                  {member.email}
                </p>
              </div>
              {/* Under the name on phones. */}
              <div className={"flex gap-2.5 max-sm:basis-full max-sm:pl-10.5"}>
                <RoleSelect
                  role={member.role}
                  maxRole={currentUserRole}
                  label={t("members.role", { name: member.nick })}
                  onRoleChange={
                    canManage
                      ? (role) =>
                          void change(
                            () =>
                              OrganizationService.setMemberRole(
                                organizationId,
                                member.id,
                                role,
                              ),
                            t("members.roleError"),
                          )
                      : undefined
                  }
                />
                {canManage ? (
                  <Button
                    data-testid={"remove-organization-member"}
                    aria-label={t("members.remove", { name: member.nick })}
                    size={"icon"}
                    variant={"destructive"}
                    onClick={() => onRemove(member)}
                  >
                    <XIcon aria-hidden className={"size-4"} />
                  </Button>
                ) : (
                  <span aria-hidden className={"w-8 max-sm:hidden"} />
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className={"m-0 mt-1 text-sm text-muted-foreground"}>
        {t("members.hint")}
      </p>
    </section>
  );
};
