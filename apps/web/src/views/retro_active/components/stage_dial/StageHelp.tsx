import { CircleHelpIcon } from "lucide-react";
import type React from "react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import type { RoomState } from "shared/model/retro/stages";
import { cn } from "@/lib/utils";

interface StageHelpProps {
  roomState: RoomState;
  className?: string;
}

/**
 * Drawer tucked behind the top edge of the retro toolbar: only its tab shows
 * until a click slides the help for the current stage up out of the toolbar.
 * A second click, moving the pointer away, Escape or focus leaving closes it.
 * Place it with `absolute bottom-full` on a wrapper around the toolbar.
 */
export const StageHelp: React.FC<StageHelpProps> = ({
  roomState,
  className,
}) => {
  const { t } = useTranslation("retro");
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const stageName = t(`stages.${roomState}.name`);

  return (
    <div
      className={cn(
        "pointer-events-none w-[min(360px,calc(100vw-16px))] overflow-hidden",
        className,
      )}
      data-testid="stage-help-root"
      data-open={open}
      onMouseLeave={() => setOpen(false)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      {/* The tab and the panel slide together; while closed the panel sits
          below the clip edge (the toolbar's top), so only the tab shows. */}
      <div
        className={cn(
          "flex flex-col items-start transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          open ? "translate-y-0" : "translate-y-[calc(100%-2rem)]",
        )}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          data-testid="stage-help"
          onClick={() => setOpen((value) => !value)}
          className={
            "pointer-events-auto flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-t-lg border-2 border-b-0 border-walnut-deep bg-walnut px-3 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-walnut-deep aria-expanded:bg-walnut-deep focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring"
          }
        >
          <CircleHelpIcon aria-hidden="true" className={"size-4"} />
          <span>{stageName}</span>
        </button>

        <section
          id={panelId}
          aria-label={t("stageHelp.label", { stage: stageName })}
          data-testid="stage-help-content"
          inert={!open}
          className={cn(
            "w-full rounded-tr-xl border-2 border-b-0 border-walnut-deep bg-popover p-4 text-popover-foreground transition-shadow duration-300",
            open && "pointer-events-auto shadow-lg",
          )}
        >
          <h2 className={"m-0 mb-2 text-base font-semibold"}>{stageName}</h2>
          <dl
            className={"m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm"}
          >
            <dt className={"font-semibold"}>{t("stageHelp.you")}</dt>
            <dd className={"m-0"}>{t(`stages.${roomState}.you`)}</dd>
            <dt className={"font-semibold"}>{t("stageHelp.facilitator")}</dt>
            <dd className={"m-0"}>{t(`stages.${roomState}.facilitator`)}</dd>
            <dt className={"font-semibold"}>{t("stageHelp.tip")}</dt>
            <dd className={"m-0"}>{t(`stages.${roomState}.tip`)}</dd>
          </dl>
        </section>
      </div>
    </div>
  );
};
