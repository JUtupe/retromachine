import { useTranslation } from "react-i18next";
import {
  WARMUP_GAMES,
  type WarmupGameId,
  type WarmupState,
} from "shared/model/warmup/warmup";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface WarmupGuideProps {
  warmup: WarmupState;
  myId: string | null;
  getPerson: (userId: string) => { name: string };
  onToggleSkip: (gameId: WarmupGameId) => void;
}

/** The TV guide: all games, and the one each person does not want to play. */
export function WarmupGuide({
  warmup: { status, gameId, skippedGames },
  myId,
  getPerson,
  onToggleSkip,
}: WarmupGuideProps) {
  const { t } = useTranslation("warmup");
  const isBusy = status === "drawing" || status === "playing";
  const currentGame = status === "drawing" ? null : gameId;

  return (
    <section
      aria-labelledby="warmup-guide-title"
      className="rounded-lg bg-note p-4 text-note-foreground shadow-sm"
    >
      <h2 id="warmup-guide-title" className="font-bold text-xl leading-tight">
        {t("guide.title")}
      </h2>
      <p className="mb-2 text-muted-foreground text-sm">{t("guide.hint")}</p>
      <ol className="grid gap-x-6 md:max-xl:grid-flow-col md:max-xl:grid-cols-2 md:max-xl:grid-rows-4">
        {WARMUP_GAMES.map(({ id }, index) => {
          const name = t(`channels.${id}.name`);
          const skippers = Object.keys(skippedGames).filter(
            (userId) => skippedGames[userId] === id,
          );
          const isSkipped = skippers.length > 0;
          const isSkippedByMe = myId !== null && skippers.includes(myId);
          const isCurrent = id === currentGame;

          return (
            <li
              key={id}
              data-testid={`warmup-program-${id}`}
              data-skipped={isSkipped}
              aria-current={isCurrent || undefined}
              className="grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-2 border-t py-2"
            >
              <span
                className={cn(
                  "relative self-start text-center font-bold font-mono text-base leading-tight",
                  isSkipped && "opacity-55",
                  isCurrent &&
                    "after:-inset-x-0.5 after:-inset-y-1.5 after:absolute after:-rotate-6 after:rounded-[52%_48%_55%_45%/48%_56%_44%_52%] after:border-[2.5px] after:border-destructive-text after:content-['']",
                )}
              >
                {index + 1}
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    "block font-semibold leading-tight",
                    isSkipped &&
                      "line-through decoration-2 decoration-destructive-text",
                  )}
                >
                  {name}
                </span>
                <span className="block text-muted-foreground text-xs leading-snug">
                  {isSkipped
                    ? t("guide.skippedBy", {
                        names: skippers
                          .map((userId) => getPerson(userId).name)
                          .join(", "),
                      })
                    : t(`channels.${id}.description`)}
                </span>
              </span>
              <Button
                variant="outline"
                size="sm"
                aria-pressed={isSkippedByMe}
                aria-label={t(
                  isSkippedByMe ? "guide.restoreGame" : "guide.skipGame",
                  { name },
                )}
                data-testid={`warmup-skip-${id}`}
                disabled={isBusy}
                onClick={() => onToggleSkip(id)}
              >
                {t(isSkippedByMe ? "guide.restore" : "guide.skip")}
              </Button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
