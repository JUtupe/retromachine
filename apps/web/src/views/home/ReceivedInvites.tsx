import { isAxiosError } from "axios";
import type React from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ReceivedInviteResponse } from "shared/model/invite/Invite.response";
import { toast } from "sonner";
import { trackEvent } from "@/analytics/analytics";
import { TeamService } from "@/api/Team.service";
import { ReceivedInviteCard } from "@/components/molecules/received_invite/ReceivedInviteCard";
import { useConfirm } from "@/context/confirm/ConfirmContext.hook";
import { useUser } from "@/context/user/UserContext.hook";
import { showError } from "@/lib/showError";
import { cn } from "@/lib/utils";

/** Invitations sent to the address of the user; nothing without any. */
export const ReceivedInvites: React.FC<{ className?: string }> = ({
  className,
}) => {
  const { t } = useTranslation(["team", "auth"]);
  const { refreshUser } = useUser();
  const { showConfirm } = useConfirm();
  const [invites, setInvites] = useState<ReceivedInviteResponse[]>([]);
  const [answeredId, setAnsweredId] = useState<string>();

  useEffect(() => {
    let active = true;
    TeamService.getReceivedInvites()
      .then((received) => {
        if (active) setInvites(received);
      })
      .catch(console.error);
    return () => {
      active = false;
    };
  }, []);

  const remove = (id: string) =>
    setInvites((current) => current.filter((invite) => invite.id !== id));

  const answer = async (
    { id }: ReceivedInviteResponse,
    send: (id: string) => Promise<void>,
    onError: (status?: number) => void,
  ): Promise<boolean> => {
    setAnsweredId(id);
    try {
      await send(id);
      remove(id);
      return true;
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status === 404) {
        remove(id);
        toast.error(t("receivedInvites.withdrawn"));
      } else {
        onError(status);
      }
      return false;
    } finally {
      setAnsweredId(undefined);
    }
  };

  const onAccept = async (invite: ReceivedInviteResponse) => {
    const accepted = await answer(
      invite,
      TeamService.acceptReceivedInvite,
      (status) =>
        showError(
          "invite_join",
          status === 409
            ? t("receivedInvites.otherOrganization")
            : t("auth:invite.joinError"),
        ),
    );
    if (!accepted) return;

    trackEvent("team_joined");
    toast.success(t("receivedInvites.accepted", { name: invite.team_name }));
    await refreshUser();
  };

  const onDecline = (invite: ReceivedInviteResponse) =>
    showConfirm({
      title: t("receivedInvites.declineQuestion", { name: invite.team_name }),
      content: t("receivedInvites.declineWarning"),
      onConfirmed: () =>
        void answer(invite, TeamService.declineReceivedInvite, () =>
          showError("invite_decline", t("receivedInvites.declineError")),
        ),
    });

  if (invites.length === 0) return null;

  return (
    <section
      aria-label={t("receivedInvites.title")}
      className={cn("w-full", className)}
    >
      <ul className={"m-0 flex list-none flex-col gap-4 p-0"}>
        {invites.map((invite) => (
          <ReceivedInviteCard
            key={invite.id}
            invite={invite}
            disabled={answeredId !== undefined}
            onAccept={() => void onAccept(invite)}
            onDecline={() => onDecline(invite)}
          />
        ))}
      </ul>
    </section>
  );
};
