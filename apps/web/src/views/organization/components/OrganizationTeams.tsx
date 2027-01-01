import { Building2Icon, LockIcon, XIcon } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { OrganizationTeamResponse } from "shared/model/organization/organization.response";
import type { UserWithTeamsResponse } from "shared/model/user/user.response";
import { toast } from "sonner";
import { TeamService } from "@/api/Team.service";
import { MoveTeamDialog } from "@/components/organisms/move_team/MoveTeamDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/context/confirm/ConfirmContext.hook";
import { useUser } from "@/context/user/UserContext.hook";
import { showError } from "@/lib/showError";

interface OrganizationTeamsProps {
  user: UserWithTeamsResponse;
  /** All teams of the organization, also those the user is not in. */
  teams: OrganizationTeamResponse[];
  onChanged: () => Promise<void>;
}

export const OrganizationTeams: React.FC<OrganizationTeamsProps> = ({
  user,
  teams,
  onChanged,
}) => {
  const { t } = useTranslation("organization");
  const { refreshUser } = useUser();
  const { showConfirm } = useConfirm();
  const [isMoveOpen, setIsMoveOpen] = useState(false);

  const ownTeamIds = new Set(user.teams.map(({ id }) => id));
  const movableTeams = user.teams.filter(
    ({ organization_id, role }) => !organization_id && role === "OWNER",
  );

  const onDelete = ({ id, name }: OrganizationTeamResponse) =>
    showConfirm({
      title: t("teams.deleteQuestion", { name }),
      content: t("teams.deleteWarning"),
      onConfirmed: async () => {
        try {
          await TeamService.deleteTeam(id);
          toast.success(t("teams.deleted", { name }));
        } catch {
          showError("team_delete", t("teams.deleteError"));
        }
        await Promise.all([onChanged(), refreshUser()]);
      },
    });

  return (
    <section aria-labelledby={"organization-teams"}>
      <h2 id={"organization-teams"} className={"font-semibold"}>
        {t("teams.title", { count: teams.length })}
      </h2>
      {teams.length === 0 && (
        <p className={"m-0 text-sm text-muted-foreground"}>
          {t("teams.empty")}
        </p>
      )}
      <ul className={"m-0 flex list-none flex-col divide-y divide-border p-0"}>
        {teams.map((team) => (
          <li
            key={team.id}
            data-testid={`organization-team-${team.name}`}
            className={"flex flex-wrap items-center gap-2.5 py-2"}
          >
            <div className={"min-w-0 flex-1 basis-40"}>
              <p className={"m-0 font-medium wrap-anywhere"}>{team.name}</p>
              <p className={"m-0 text-sm text-muted-foreground"}>
                {t("teams.people", { count: team.members_count })}
              </p>
            </div>
            {!ownTeamIds.has(team.id) && (
              <Badge variant={"outline"}>
                <LockIcon aria-hidden />
                {t("teams.notMember")}
              </Badge>
            )}
            <Button
              data-testid={"delete-organization-team"}
              aria-label={t("teams.delete", { name: team.name })}
              size={"icon"}
              variant={"destructive"}
              onClick={() => onDelete(team)}
            >
              <XIcon aria-hidden className={"size-4"} />
            </Button>
          </li>
        ))}
      </ul>

      {movableTeams.length > 0 && (
        <Button
          data-testid={"open-move-team"}
          className={"mt-2"}
          variant={"outline"}
          onClick={() => setIsMoveOpen(true)}
        >
          <Building2Icon aria-hidden />
          {t("teams.move")}
        </Button>
      )}
      <MoveTeamDialog
        teams={movableTeams}
        open={isMoveOpen}
        onOpenChange={setIsMoveOpen}
        onMoved={() => void onChanged()}
      />
    </section>
  );
};
