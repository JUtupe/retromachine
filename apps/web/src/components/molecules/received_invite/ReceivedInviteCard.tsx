import { MailOpenIcon } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import type { ReceivedInviteResponse } from "shared/model/invite/Invite.response";
import { OrganizationLogo } from "@/components/molecules/organization_logo/OrganizationLogo";
import { Button } from "@/components/ui/button";

interface ReceivedInviteCardProps {
  invite: ReceivedInviteResponse;
  /** An answer is being sent. */
  disabled?: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export const ReceivedInviteCard: React.FC<ReceivedInviteCardProps> = ({
  invite,
  disabled,
  onAccept,
  onDecline,
}) => {
  const { t } = useTranslation("team");
  const name = invite.team_name;

  return (
    <li
      data-testid={`received-invite-${name}`}
      className={
        "flex w-full flex-col gap-3 rounded-xl border-2 border-accent bg-card p-4 shadow-md sm:flex-row sm:items-center sm:p-5"
      }
    >
      {invite.organization_name ? (
        <OrganizationLogo
          name={invite.organization_name}
          logoId={invite.organization_logo_id}
        />
      ) : (
        <MailOpenIcon aria-hidden className={"size-6 shrink-0 max-sm:hidden"} />
      )}

      <div className={"min-w-0 grow"}>
        <p className={"m-0 text-lg font-semibold wrap-anywhere"}>{name}</p>
        <p className={"m-0 text-sm text-muted-foreground wrap-anywhere"}>
          {invite.invited_by &&
            t("receivedInvites.from", { name: invite.invited_by })}
        </p>
        {invite.organization_name && (
          <p className={"m-0 text-sm text-muted-foreground wrap-anywhere"}>
            {t("receivedInvites.organization", {
              name: invite.organization_name,
            })}
          </p>
        )}
      </div>

      <div className={"flex shrink-0 gap-2 max-sm:[&>button]:flex-1"}>
        <Button
          data-testid={"accept-invite"}
          aria-label={t("receivedInvites.acceptTeam", { name })}
          size={"lg"}
          disabled={disabled}
          onClick={onAccept}
        >
          {t("receivedInvites.accept")}
        </Button>
        <Button
          data-testid={"decline-invite"}
          aria-label={t("receivedInvites.declineTeam", { name })}
          variant={"outline"}
          size={"lg"}
          disabled={disabled}
          onClick={onDecline}
        >
          {t("receivedInvites.decline")}
        </Button>
      </div>
    </li>
  );
};
