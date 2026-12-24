import type React from "react";
import type {
  RetroArchiveColumn,
  RetroArchiveTopic,
} from "shared/model/retro/retro.response";
import { ColumnHeader } from "@/components/molecules/column_header/ColumnHeader";
import { pluralText } from "@/lib/pluralText";
import { PersonLabel } from "./PersonLabel";
import { SummarySection } from "./SummarySection";

export const ColumnsSection: React.FC<{ columns: RetroArchiveColumn[] }> = ({
  columns,
}) => (
  <SummarySection title={"Karty"} data-testid="summary-columns">
    <div
      className={
        "grid grid-cols-1 items-start gap-4 md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]"
      }
    >
      {columns.map((column) => (
        <div
          key={column.id}
          data-testid="summary-column"
          className={"flex min-w-0 flex-col gap-2"}
        >
          <ColumnHeader
            header={column.name ?? "Bez kolumny"}
            description={column.description || undefined}
          />

          {column.topics.length === 0 && (
            <p
              className={
                "m-0 rounded-xl border-2 border-dashed border-border p-4 text-center text-sm text-muted-foreground"
              }
            >
              Brak kart
            </p>
          )}

          {column.topics
            .toSorted((a, b) => b.votes - a.votes)
            .map((topic) => (
              <Topic key={topic.id} topic={topic} />
            ))}
        </div>
      ))}
    </div>
  </SummarySection>
);

const Topic: React.FC<{ topic: RetroArchiveTopic }> = ({ topic }) => (
  <article
    data-testid="summary-topic"
    className={
      "rounded-xl border border-border bg-note text-sm text-note-foreground shadow-sm"
    }
  >
    <ul className={"m-0 list-none divide-y divide-border p-0"}>
      {topic.cards.map((card) => (
        <li key={card.id} className={"flex flex-col gap-2 p-3"}>
          <p className={"m-0 wrap-break-word whitespace-pre-line"}>
            {card.text}
          </p>
          <PersonLabel person={card.author} size={"sm"} />
        </li>
      ))}
    </ul>

    <p
      className={
        "m-0 flex justify-between border-t border-border px-3 py-1.5 font-mono text-xs text-muted-foreground"
      }
    >
      <span>
        {topic.votes}{" "}
        {pluralText(topic.votes, {
          one: "głos",
          few: "głosy",
          other: "głosów",
        })}
      </span>
      {topic.cards.length > 1 && (
        <span>
          {topic.cards.length}{" "}
          {pluralText(topic.cards.length, {
            one: "karta",
            few: "karty",
            other: "kart",
          })}{" "}
          w temacie
        </span>
      )}
    </p>
  </article>
);
