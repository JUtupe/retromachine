import type React from "react";
import { useTranslation } from "react-i18next";
import type {
  RetroArchive,
  RetroArchiveActionPoint,
} from "shared/model/retro/retro.response";
import {
  Card,
  CardAuthor,
  CardContent,
} from "@/components/molecules/card/Card";
import { getPersonName } from "./personName";
import { SummarySection } from "./SummarySection";

interface ActionPointsSectionProps {
  source: RetroArchive["source"];
  actionPoints: RetroArchiveActionPoint[];
}

export const ActionPointsSection: React.FC<ActionPointsSectionProps> = ({
  source,
  actionPoints,
}) => {
  const { t } = useTranslation("archive");

  return (
    <SummarySection
      title={t("summary.actionPoints.title")}
      hint={
        source === "snapshot"
          ? t("summary.actionPoints.fromSnapshot")
          : t("summary.actionPoints.fromBoard")
      }
      data-testid="summary-action-points"
    >
      {actionPoints.length === 0 ? (
        <p className={"m-0 text-sm text-muted-foreground"}>
          {t("summary.actionPoints.empty")}
        </p>
      ) : (
        <div className={"grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"}>
          {sortByOwner(actionPoints).map(({ id, text, owner }) => (
            <Card id={id} key={id}>
              <CardContent text={text} />
              <CardAuthor
                author={
                  owner
                    ? {
                        id: owner.id,
                        name: getPersonName(owner, t),
                        avatar: owner.avatar_link ?? "",
                      }
                    : undefined
                }
              />
            </Card>
          ))}
        </div>
      )}
    </SummarySection>
  );
};

/** One person's action points next to each other, those without an owner last. */
const sortByOwner = (actionPoints: RetroArchiveActionPoint[]) => {
  const ownerIds = actionPoints.map(({ owner }) => owner?.id);
  const rank = ({ owner }: RetroArchiveActionPoint) =>
    owner ? ownerIds.indexOf(owner.id) : ownerIds.length;

  return actionPoints.toSorted((a, b) => rank(a) - rank(b));
};
