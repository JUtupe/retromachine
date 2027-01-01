import { reorder } from "@atlaskit/pragmatic-drag-and-drop/reorder";
import { EraserIcon, PlusIcon, RefreshCwIcon, Share2Icon } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate } from "react-router";
import { MAX_COLUMNS } from "shared/model/limits";
import type { RetroCreateRequest } from "shared/model/retro/retro.request";
import type { TeamResponse } from "shared/model/team/team.response";
import type { UserResponse } from "shared/model/user/user.response";
import type { WarmupSelection } from "shared/model/warmup/warmup";
import { toast } from "sonner";
import { trackEvent } from "@/analytics/analytics";
import type { AnalyticsEvents } from "@/analytics/events";
import { RetroService } from "@/api/Retro.service";
import { findTemplateId, getRandomTemplate } from "@/api/RetroTemplate.service";
import { TeamService } from "@/api/Team.service";
import { UserService } from "@/api/User.service";
import { BoardCreator } from "@/components/molecules/board_creator/BoardCreator";
import { BoardCreatorColumn } from "@/components/molecules/board_creator/BoardCreatorColumn";
import {
  PageCard,
  PageCardContent,
  PageCardHeader,
} from "@/components/molecules/page_card/PageCard";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";
import Navbar from "@/components/organisms/navbar/Navbar";
import { ResponsivePageLayout } from "@/components/organisms/responsive_page_layout/ResponsivePageLayout";
import { AvatarGroup } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useUser } from "@/context/user/UserContext.hook";
import { showError } from "@/lib/showError";
import { uuidv4 } from "@/lib/uuid";
import { WarmupChooser } from "./WarmupChooser";

export interface Column {
  id: string;
  name: string;
  desc: string | null;
}

interface RawColumn {
  name: string;
  desc: string | null;
}

const getWarmupChoice = (
  warmup: WarmupSelection,
): AnalyticsEvents["retro_started"]["warmup"] => {
  if (warmup.mode === "selected") return warmup.gameId;
  return warmup.mode === "none" ? "none" : "random";
};

export const RetroCreateView: React.FC = () => {
  const { t } = useTranslation(["retro", "common"]);
  const [clicked, setClicked] = useState(false);
  const teamId = new URLSearchParams(location.search).get("teamId") ?? "";
  const { user } = useUser();
  const navigate = useNavigate();
  const hasTeamAccess = Boolean(
    teamId && user?.teams.some((team) => team.id === teamId),
  );

  useEffect(() => {
    if (!hasTeamAccess) return;

    Promise.all([
      TeamService.getTeamById(teamId),
      UserService.getUsersByTeamId(teamId),
    ])
      .then(([team, users]) => {
        setTeam(team);
        setTeamUsers(users);
      })
      .catch(() => navigate("/", { replace: true }));
  }, [hasTeamAccess, navigate, teamId]);

  const [team, setTeam] = useState<TeamResponse | null>(null);
  const [teamUsers, setTeamUsers] = useState<UserResponse[]>([]);

  const [columns, setColumns] = useState<Array<Column>>([]);
  const [templateId, setTemplateId] = useState<number | null>(null);
  const [warmup, setWarmup] = useState<WarmupSelection>({
    mode: "deferred-random",
  });

  // Inline rather than calling randomizeTemplate: that function is declared
  // after the early return below, so it does not exist yet when the user has
  // no access to the team and this effect still runs.
  useEffect(() => {
    if (!hasTeamAccess) return;
    getRandomTemplate(null)
      .then((template) => {
        setTemplateId(template.id);
        setColumns(
          template.columns.map((col) => ({
            id: uuidv4(),
            name: col.name,
            desc: col.desc,
          })),
        );
      })
      .catch(console.log);
  }, [hasTeamAccess]);

  if (!hasTeamAccess) {
    return <Navigate to={"/"} />;
  }

  const onAddColumn = () => {
    const column = {
      id: uuidv4(),
      color: "#ffffff",
      name: "",
      desc: "",
    };

    setColumns([...columns, column]);
  };

  const onChangeColumn = (id: string, column: RawColumn) => {
    const columnIndex = columns.findIndex((column) => column.id === id);
    if (columnIndex === -1) return;

    const columnsTemp: Column[] = [];

    columns.forEach((_column, index) => {
      if (index !== columnIndex) {
        columnsTemp.push(_column);
        return;
      }

      columnsTemp.push({
        id: id,
        ...column,
      });
    });

    setColumns(columnsTemp);
  };

  const onDeleteColumn = (id: string) => {
    const columnIndex = columns.findIndex((column) => column.id === id);

    const newColumns = [...columns];
    newColumns.splice(columnIndex, 1);

    setColumns(newColumns);
  };

  const onCreateRetroClick = async () => {
    setClicked(true);

    const request: RetroCreateRequest = {
      teamId: teamId,
      columns: columns,
      warmup,
    };

    RetroService.createRetro(request)
      .then((retro) => {
        trackEvent("retro_started", {
          warmup: getWarmupChoice(warmup),
          template: findTemplateId(columns),
          columns: columns.length,
        });
        const retroUrl = `${window.location.origin}/retro/${retro.data.id}`;

        navigator.clipboard
          ?.writeText(retroUrl)
          .then(() => {
            toast.success(t("create.started"), {
              duration: 4000,
            });
          })
          .catch(() => {
            toast.success(t("create.startedNotCopied"), {
              duration: 4000,
            });
          });

        navigate(`/retro/${retro.data.id}`);
      })
      .catch((e) => {
        console.log(e);
        showError("retro_create", t("common:error"));
        setClicked(false);
        navigate("/");
      });
  };

  const randomizeTemplate = () => {
    getRandomTemplate(templateId)
      .then((template) => {
        setTemplateId(template.id);
        setColumns(
          template.columns.map((col) => ({
            id: uuidv4(),
            name: col.name,
            desc: col.desc,
          })),
        );
      })
      .catch(console.log);
  };

  const clearTemplate = () => {
    setColumns([]);
    setTemplateId(null);
  };

  if (!team) {
    return (
      <>
        <Navbar />
        {t("common:loading")}
      </>
    );
  }

  return (
    <>
      <Navbar />
      <ResponsivePageLayout>
        <PageCard>
          <PageCardHeader>
            {t("create.title", { team: team.name })}
          </PageCardHeader>

          <PageCardContent>
            <AvatarGroup className="mb-2 sm:mb-4">
              {teamUsers.map((user) => (
                <Tooltip key={user.id}>
                  <TooltipTrigger
                    render={
                      <UserAvatar
                        avatarUrl={user.avatar_link}
                        name={user.nick}
                      />
                    }
                  />
                  <TooltipContent>{user.nick}</TooltipContent>
                </Tooltip>
              ))}
            </AvatarGroup>

            <WarmupChooser warmup={warmup} onChange={setWarmup} />

            <section className="mt-4 flex flex-col gap-2">
              <h2 className="font-medium">{t("create.template")}</h2>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    className="w-full sm:w-auto"
                    data-testid={"randomize-template"}
                    onClick={() => randomizeTemplate()}
                  >
                    <RefreshCwIcon />
                    {t("create.randomizeTemplate")}
                  </Button>

                  <Button
                    className="w-full sm:w-auto"
                    data-testid={"clear-template"}
                    onClick={() => clearTemplate()}
                    variant={"destructive"}
                  >
                    <EraserIcon />
                    {t("create.clearTemplate")}
                  </Button>
                </div>

                <Button
                  className="w-full sm:w-auto"
                  disabled={columns.length >= MAX_COLUMNS}
                  onClick={onAddColumn}
                >
                  <PlusIcon />
                  {t("create.addColumn")}
                </Button>
              </div>

              <BoardCreator
                className={"min-h-20"}
                onColumnReorder={({ fromId, toId }) => {
                  const fromIndex = columns.findIndex((c) => c.id === fromId);
                  const toIndex = columns.findIndex((c) => c.id === toId);
                  if (fromIndex === -1 || toIndex === -1) return;
                  if (fromIndex === toIndex) return;

                  setColumns(
                    reorder({
                      list: columns,
                      startIndex: fromIndex,
                      finishIndex: toIndex,
                    }),
                  );
                  setTemplateId(null);
                }}
              >
                {columns.map((column) => (
                  <BoardCreatorColumn
                    id={column.id}
                    key={column.id}
                    onChange={({ name, desc }) =>
                      onChangeColumn(column.id, { name, desc })
                    }
                    onDelete={() => onDeleteColumn(column.id)}
                    name={column.name}
                    desc={column.desc ?? ""}
                    withDescription
                  />
                ))}
              </BoardCreator>
            </section>

            <Button
              data-testid={"create-retro-confirm"}
              className={"mt-4"}
              disabled={clicked}
              onClick={onCreateRetroClick}
            >
              <Share2Icon />
              {t("create.start")}
            </Button>
            <span className={"text-sm mx-auto"}>{t("create.startHint")}</span>
          </PageCardContent>
        </PageCard>
      </ResponsivePageLayout>
    </>
  );
};
