import type React from "react";
import { useTranslation } from "react-i18next";
import type {
  RetroArchiveColumn,
  RetroAttendance,
  RetroPerson,
} from "shared/model/retro/retro.response";
import { PersonLabel } from "./PersonLabel";
import { SummarySection } from "./SummarySection";

interface AttendanceSectionProps {
  attendance: RetroAttendance | null;
  columns: RetroArchiveColumn[];
}

export const AttendanceSection: React.FC<AttendanceSectionProps> = ({
  attendance,
  columns,
}) => {
  const { t } = useTranslation("archive");

  if (!attendance) {
    const authors = getAuthors(columns);

    return (
      <SummarySection
        title={t("summary.attendance.title")}
        data-testid="summary-attendance"
      >
        <p className={"m-0 text-sm"} data-testid="summary-attendance-unknown">
          {t("summary.attendance.unknown")}
        </p>
        {authors.length > 0 && (
          <>
            <h3 className={"m-0 text-sm font-semibold text-muted-foreground"}>
              {t("summary.attendance.cardAuthors")}
            </h3>
            <PeopleList people={authors} />
          </>
        )}
      </SummarySection>
    );
  }

  return (
    <SummarySection
      title={t("summary.attendance.title")}
      hint={
        attendance.isComplete ? undefined : t("summary.attendance.incomplete")
      }
      data-testid="summary-attendance"
    >
      {attendance.people.length === 0 ? (
        <p className={"m-0 text-sm text-muted-foreground"}>
          {t("summary.attendance.nobody")}
        </p>
      ) : (
        <PeopleList people={attendance.people} />
      )}
    </SummarySection>
  );
};

const PeopleList: React.FC<{ people: RetroPerson[] }> = ({ people }) => (
  <ul className={"m-0 flex list-none flex-wrap gap-2 p-0"}>
    {people.map((person) => (
      <li
        key={person.id}
        data-testid="summary-person"
        className={
          "min-w-0 rounded-xl border border-border bg-note py-1.5 pr-3 pl-1.5 text-sm text-note-foreground shadow-sm"
        }
      >
        <PersonLabel person={person} />
      </li>
    ))}
  </ul>
);

const getAuthors = (columns: RetroArchiveColumn[]): RetroPerson[] => {
  const authors = columns.flatMap((column) =>
    column.topics.flatMap((topic) => topic.cards.map((card) => card.author)),
  );

  return Array.from(
    new Map(authors.map((author) => [author.id, author])).values(),
  );
};
