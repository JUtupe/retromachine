import dayjs from "dayjs";
import { ArrowRightIcon } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type {
  RetroResponse,
  RetroStats,
} from "shared/model/retro/retro.response";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Cassette,
  type CassetteColor,
} from "@/views/retro_archive/components/Cassette";

type RetroTapeProps = {
  retro: RetroResponse;
  color: CassetteColor;
};

const tapeClassName =
  "flex flex-col gap-3 rounded-xl border-2 bg-note p-3 text-note-foreground shadow-sm transition hover:translate-y-0.5 hover:shadow-none focus-visible:outline-2 focus-visible:outline-ring";

/** One retrospective on the archive shelf; the whole tape is the link. */
export const RetroTape: React.FC<RetroTapeProps> = ({ retro, color }) => {
  const { t } = useTranslation(["archive", "common"]);
  const date = dayjs(retro.date);
  const day = date.format(t("common:dateFormat"));
  const time = date.format("HH:mm");

  if (retro.is_running) {
    return (
      <Link
        to={`/retro/${retro.id}/reflection`}
        data-testid="current-retro"
        className={cn(tapeClassName, "border-destructive")}
      >
        <span className="sr-only">{t("tape.running", { date: day })}</span>
        <Cassette date={day} color="recording" isRecording />
        <span className="mt-auto flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <span
              aria-hidden
              className="size-2 rounded-full bg-destructive motion-safe:animate-pulse"
            />
            {t("tape.recording")}
          </span>
          <span className={cn(buttonVariants({ size: "lg" }), "px-3")}>
            {t("tape.join")}
            <ArrowRightIcon data-icon="inline-end" />
          </span>
        </span>
      </Link>
    );
  }

  return (
    <Link
      to={`/retro/${retro.id}/summary`}
      data-testid="retro"
      className={cn(tapeClassName, "border-border hover:border-accent")}
    >
      <span className="sr-only">{t("tape.finished", { date: day, time })}</span>{" "}
      <Cassette date={day} time={time} color={color} />
      {retro.stats && <TapeStats stats={retro.stats} />}
    </Link>
  );
};

const TapeStats: React.FC<{ stats: RetroStats }> = ({ stats }) => {
  const { t } = useTranslation("archive");
  const rows = [
    { label: t("tape.stats.cards"), value: stats.cards },
    { label: t("tape.stats.topics"), value: stats.topics },
    { label: t("tape.stats.votes"), value: stats.votes },
  ];

  return (
    <dl className="m-0 grid grid-cols-3 text-center" data-testid="retro-stats">
      {rows.map(({ label, value }) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="m-0 font-mono text-lg leading-6 font-semibold">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
};
