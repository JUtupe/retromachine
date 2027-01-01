import { XIcon } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { normalizeEmail } from "shared/model/user/email";
import type { UserRole } from "shared/model/user/user.role";
import { toast } from "sonner";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUser } from "@/context/user/UserContext.hook";
import { useTeamData } from "@/hooks/useTeamData";
import { useTeamRole } from "@/hooks/useTeamRole";
import { showError } from "@/lib/showError";
import { useTeamStore } from "@/store/useTeamStore";

type UserPickerProps = {
  teamId: string;
};

export const TeamMemberPicker: React.FC<UserPickerProps> = ({ teamId }) => {
  const { t } = useTranslation(["team", "common"]);
  const [email, setEmail] = useState<string>("");

  const { users, invites } = useTeamData(teamId);
  const { user } = useUser();
  const { isOwner, role: currentUserRole } = useTeamRole(teamId);
  const { putTeamMember, removeTeamMember } = useTeamStore();

  const onUserAdd = () => {
    const mailRegex = /\S+@\S+\.\S+/;
    const newEmail = normalizeEmail(email);

    if (newEmail.length === 0 || !mailRegex.test(newEmail)) {
      return;
    }

    if (users.map((user) => user.email).includes(newEmail)) {
      toast.error(t("members.alreadyExists"));
      return;
    }

    // Sending it again would take away a role that was set in the meantime.
    if (invites.some((invite) => invite.email === newEmail)) {
      toast.error(t("members.alreadyInvited"));
      return;
    }

    putTeamMember(teamId, { email: newEmail, role: "USER" })
      .then(() => {
        setEmail("");
      })
      .catch(() => {
        showError("team_members", t("members.addError"));
      });
  };

  const onUserRoleChange = (email: string, role: UserRole) => {
    putTeamMember(teamId, { email: email, role }).catch(() => {
      showError("team_members", t("members.roleError"));
    });
  };

  const onUserDelete = (email: string) => {
    removeTeamMember(teamId, email).catch(() => {
      showError("team_members", t("members.removeError"));
    });
  };

  return (
    <div
      className={
        "flex flex-col items-center gap-2 min-w-[100px] min-h-[34px] rounded-lg"
      }
    >
      {[...users, ...invites].map((member) => {
        const isCurrentUser = member.email === user?.email;
        const hasHigherRoleThanCurrentUser = hasHigherRole(
          currentUserRole ?? "USER",
          member.role,
        );

        const enableRoleChanging =
          !isCurrentUser && !hasHigherRoleThanCurrentUser;

        return (
          <TeamMember
            avatarUrl={
              "avatar_link" in member ? member?.avatar_link : undefined
            }
            key={member.email}
            isInvited={!("avatar_link" in member)}
            email={member.email}
            role={member.role}
            maxRole={currentUserRole ?? "USER"}
            onRoleChange={
              enableRoleChanging
                ? (role) => onUserRoleChange(member.email, role)
                : undefined
            }
            onDelete={
              isOwner && !isCurrentUser
                ? () => onUserDelete(member.email)
                : undefined
            }
          />
        );
      })}

      <div className="flex w-full items-center gap-2">
        <Input
          data-testid={"new-user-email"}
          value={email}
          placeholder={t("members.emailPlaceholder")}
          onChange={(event) => setEmail(event.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              onUserAdd();
            }
          }}
        />

        {email.length > 0 && (
          <Button
            type="button"
            variant={"ghost"}
            size={"icon"}
            data-testid={"clear-user-email"}
            aria-label={t("members.clearEmail")}
            onClick={() => {
              setEmail("");
            }}
          >
            <XIcon aria-hidden="true" className={"size-4"} />
          </Button>
        )}
        <Button
          type="button"
          variant={"outline"}
          data-testid={"add-user"}
          onClick={onUserAdd}
        >
          {t("common:add")}
        </Button>
      </div>
      <p className={"w-full text-sm text-muted-foreground"}>
        {t("members.inviteHint")}
      </p>
    </div>
  );
};

type UserProps = {
  email: string;
  avatarUrl?: string;
  /** Has not accepted the invitation yet. */
  isInvited: boolean;
  role: UserRole;
  maxRole: UserRole;
  onRoleChange?: (role: UserRole) => void;
  onDelete?: () => void;
};

const TeamMember: React.FC<UserProps> = ({
  email,
  avatarUrl,
  isInvited,
  role,
  maxRole,
  onRoleChange,
  onDelete,
}) => {
  const { t } = useTranslation("team");

  return (
    <div
      data-testid="team-member-row"
      data-email={email}
      className={
        "flex grow items-center bg-card text-card-foreground border border-border w-full gap-2.5 min-h-10 p-1.5 rounded-md [line-break:anywhere]"
      }
    >
      <UserAvatar size={"sm"} avatarUrl={avatarUrl} name={email} />

      <span className={"grow"}>{email}</span>

      {isInvited && (
        <Badge variant={"outline"} data-testid={"invited-badge"}>
          {t("members.invited")}
        </Badge>
      )}

      <Select
        value={role}
        onValueChange={(value) => value && onRoleChange?.(value)}
        itemToStringLabel={(role) => t(`roles.${role}`)}
      >
        <SelectTrigger
          disabled={!onRoleChange}
          aria-label={t("members.role")}
          data-testid="member-role-select"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ROLES_HIERARCHY.map((role) => (
            <SelectItem
              key={role}
              value={role}
              disabled={hasHigherRole(maxRole, role)}
            >
              {t(`roles.${role}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {!!onDelete && (
        <Button
          data-testid={"remove-user"}
          aria-label={t("members.remove")}
          size={"icon"}
          onClick={onDelete}
          variant={"destructive"}
        >
          <XIcon aria-hidden="true" className={"size-4"} />
        </Button>
      )}
    </div>
  );
};

const ROLES_HIERARCHY: UserRole[] = ["OWNER", "ADMIN", "USER"];
const hasHigherRole = (first: UserRole, second: UserRole): boolean => {
  const firstIndex = ROLES_HIERARCHY.indexOf(first);
  const secondIndex = ROLES_HIERARCHY.indexOf(second);

  if (firstIndex === -1 || secondIndex === -1) {
    throw new Error(`Unknown role: ${firstIndex === -1 ? first : second}`);
  }

  return firstIndex > secondIndex;
};
