import type React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { getOrganizationConflict } from "@/api/Organization.service";
import { TeamService } from "@/api/Team.service";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUser } from "@/context/user/UserContext.hook";
import { showError } from "@/lib/showError";

interface MovableTeam {
  id: string;
  name: string;
}

interface MoveTeamDialogProps {
  /** Teams to choose from; with only one there is nothing to choose. */
  teams: MovableTeam[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMoved?: () => void;
}

/** Moves a team of the user to their organization. */
export const MoveTeamDialog: React.FC<MoveTeamDialogProps> = ({
  teams,
  open,
  onOpenChange,
  onMoved,
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent showCloseButton={false} className={"sm:max-w-md"}>
      {/* Mounted with the dialog, so every opening starts from scratch. */}
      <MoveTeamContent
        teams={teams}
        onMoved={() => {
          onOpenChange(false);
          onMoved?.();
        }}
      />
    </DialogContent>
  </Dialog>
);

const MoveTeamContent: React.FC<{
  teams: MovableTeam[];
  onMoved: () => void;
}> = ({ teams, onMoved }) => {
  const { t } = useTranslation(["organization", "common"]);
  const { user, refreshUser } = useUser();
  const [teamId, setTeamId] = useState<string | undefined>(teams[0]?.id);
  const [conflictingEmails, setConflictingEmails] = useState<string[]>([]);
  const [isMoving, setIsMoving] = useState(false);
  const team = teams.find(({ id }) => id === teamId);

  const onMove = async () => {
    if (!team) return;

    setConflictingEmails([]);
    setIsMoving(true);
    try {
      await TeamService.moveTeamToOrganization(team.id);
      toast.success(t("moving.done", { name: team.name }));
      onMoved();
      await refreshUser();
    } catch (error) {
      const emails = getOrganizationConflict(error)?.emails;
      if (emails) setConflictingEmails(emails);
      else showError("team_move", t("moving.error"));
    } finally {
      setIsMoving(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("moving.title")}</DialogTitle>
      </DialogHeader>

      {teams.length > 1 ? (
        <Select
          value={teamId}
          itemToStringLabel={(id) =>
            teams.find((team) => team.id === id)?.name ?? ""
          }
          onValueChange={(id) => {
            setTeamId(id ?? undefined);
            setConflictingEmails([]);
          }}
        >
          <SelectTrigger
            aria-label={t("moving.team")}
            data-testid={"move-team-select"}
            className={"w-full"}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {teams.map(({ id, name }) => (
              <SelectItem key={id} value={id}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <p className={"m-0 text-base font-semibold wrap-anywhere"}>
          {team?.name}
        </p>
      )}

      <p className={"m-0 text-base wrap-anywhere"}>
        {t("moving.description", { name: user?.organization?.name ?? "" })}
      </p>

      {conflictingEmails.length > 0 && (
        <div
          role="alert"
          data-testid={"move-team-conflict"}
          className={
            "rounded-lg border border-destructive p-3 text-sm wrap-anywhere"
          }
        >
          <p className={"m-0 font-semibold"}>{t("moving.conflict")}</p>
          <ul className={"my-1 list-disc pl-5"}>
            {conflictingEmails.map((email) => (
              <li key={email}>{email}</li>
            ))}
          </ul>
          <p className={"m-0"}>{t("moving.conflictHint")}</p>
        </div>
      )}

      <DialogFooter className={"border-t-0 bg-transparent pt-0"}>
        <DialogClose
          render={
            <Button variant={"outline"} size={"lg"}>
              {t("common:cancel")}
            </Button>
          }
        />
        <Button
          size={"lg"}
          data-testid={"confirm-move-team"}
          disabled={isMoving || !team}
          onClick={() => void onMove()}
        >
          {t("moving.move")}
        </Button>
      </DialogFooter>
    </>
  );
};
