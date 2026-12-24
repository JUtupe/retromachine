import type React from "react";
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
  if (!attendance) {
    const authors = getAuthors(columns);

    return (
      <SummarySection title={"Kto był"} data-testid="summary-attendance">
        <p className={"m-0 text-sm"} data-testid="summary-attendance-unknown">
          Nie wiadomo. To retro odbyło się, zanim zaczęliśmy zapisywać obecność.
        </p>
        {authors.length > 0 && (
          <>
            <h3 className={"m-0 text-sm font-semibold text-muted-foreground"}>
              Autorzy kart
            </h3>
            <PeopleList people={authors} />
          </>
        )}
      </SummarySection>
    );
  }

  return (
    <SummarySection
      title={"Kto był"}
      hint={
        attendance.isComplete
          ? undefined
          : "Lista może być niepełna: gdy to retro się zaczęło, nie zapisywaliśmy jeszcze obecności."
      }
      data-testid="summary-attendance"
    >
      {attendance.people.length === 0 ? (
        <p className={"m-0 text-sm text-muted-foreground"}>
          Nikt nie wszedł na to retro.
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
