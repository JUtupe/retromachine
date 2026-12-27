import { useTranslation } from "react-i18next";
import {
  isWarmupGameId,
  WARMUP_GAMES,
  type WarmupSelection,
} from "shared/model/warmup/warmup";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface Props {
  warmup: WarmupSelection;
  onChange: (warmup: WarmupSelection) => void;
}
export function WarmupChooser({ warmup, onChange }: Props) {
  const { t } = useTranslation(["retro", "warmup"]);
  const isWarmupSelected = warmup.mode === "selected";
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-medium">{t("create.warmup.title")}</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Button
          type="button"
          data-testid="warmup-choice-none"
          variant={warmup.mode === "none" ? "default" : "outline"}
          aria-pressed={warmup.mode === "none"}
          className="h-full min-h-16 flex-col items-start gap-1 whitespace-normal p-3 text-left"
          onClick={() => onChange({ mode: "none" })}
        >
          <span className="font-medium">{t("create.warmup.none")}</span>
          <span className="text-xs opacity-75">
            {t("create.warmup.noneHint")}
          </span>
        </Button>

        <Button
          type="button"
          data-testid="warmup-choice-random"
          variant={warmup.mode === "deferred-random" ? "default" : "outline"}
          aria-pressed={warmup.mode === "deferred-random"}
          className="h-full min-h-16 flex-col items-start gap-1 whitespace-normal p-3 text-left"
          onClick={() => onChange({ mode: "deferred-random" })}
        >
          <span className="font-medium">{t("create.warmup.random")}</span>
          <span className="text-xs opacity-75">
            {t("create.warmup.randomHint")}
          </span>
        </Button>

        <div
          data-selected={isWarmupSelected}
          className={cn(
            "group relative flex min-h-16 rounded-lg border shadow-sm transition-colors hover:shadow-none",
            isWarmupSelected
              ? "border-transparent bg-primary text-primary-foreground hover:bg-primary/80"
              : "border-border bg-background hover:bg-muted hover:text-foreground",
          )}
        >
          <Select
            value={isWarmupSelected ? warmup.gameId : null}
            onValueChange={(gameId) => {
              if (isWarmupGameId(gameId)) {
                onChange({ mode: "selected", gameId });
              }
            }}
            itemToStringLabel={(gameId) =>
              isWarmupGameId(gameId) ? t(`warmup:channels.${gameId}.name`) : ""
            }
          >
            <SelectTrigger
              id="warmup-select"
              className="relative h-full min-h-16 w-full flex-col items-start justify-center gap-2 border-0 bg-transparent p-3 pr-8 text-left text-inherit shadow-none hover:bg-transparent focus-visible:ring-0 [&>svg]:absolute [&>svg]:top-3 [&>svg]:right-3"
              data-testid="warmup-select"
              aria-label={t("create.warmup.select")}
            >
              <span className="flex w-full flex-col gap-2">
                <span className="text-sm font-medium">
                  {t("create.warmup.select")}
                </span>
                <SelectValue
                  className="min-h-4 w-full flex-none"
                  placeholder="-"
                />
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {WARMUP_GAMES.map(({ id }) => (
                  <SelectItem key={id} value={id}>
                    {t(`warmup:channels.${id}.name`)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>
    </section>
  );
}
