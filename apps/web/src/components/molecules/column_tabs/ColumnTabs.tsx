import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

interface ColumnTabsProps {
  /** `suggestions`: how many groups of cards wait for a decision there. */
  columns: { id: string; name: string; suggestions?: number }[];
  className?: string;
  children: React.ReactNode;
}

/**
 * Retro columns: side by side on wide screens; on phones one column per
 * screen with scroll snapping and a tab bar, so it is clear that more
 * columns exist (and cards can still be dragged between them).
 */
export const ColumnTabs: React.FC<ColumnTabsProps> = ({
  columns,
  className,
  children,
}) => {
  const { t } = useTranslation("components");
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const onScroll = () => {
      if (scroller.clientWidth === 0) return;
      setActive(Math.round(scroller.scrollLeft / scroller.clientWidth));
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, []);

  const goTo = (index: number) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollTo({
      left: index * scroller.clientWidth,
      behavior: "smooth",
    });
  };

  return (
    <div className={"flex min-h-0 flex-1 flex-col"}>
      {columns.length > 1 && (
        <div
          role={"tablist"}
          aria-label={t("column.tabs")}
          className={
            "sticky top-0 z-10 flex gap-1 overflow-x-auto bg-background/95 px-2 py-1.5 md:hidden"
          }
        >
          {columns.map((column, index) => (
            <button
              key={column.id}
              type={"button"}
              role={"tab"}
              aria-selected={index === active}
              onClick={() => goTo(index)}
              className={cn(
                "shrink-0 cursor-pointer rounded-full border-2 border-border px-3 py-1 text-sm whitespace-nowrap",
                index === active &&
                  "border-secondary bg-secondary text-secondary-foreground",
              )}
            >
              {column.name || t("column.numbered", { number: index + 1 })}
              {!!column.suggestions && (
                <span
                  className={
                    "ml-1.5 rounded-full bg-accent px-1.5 text-xs font-semibold text-accent-foreground"
                  }
                >
                  <span aria-hidden>{column.suggestions}</span>
                  <span className={"sr-only"}>
                    {t("column.suggestions", { count: column.suggestions })}
                  </span>
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <div
        ref={scrollerRef}
        className={cn(
          "grid min-h-0 flex-1 grid-flow-col [grid-auto-columns:minmax(300px,1fr)]",
          "max-md:snap-x max-md:snap-mandatory max-md:overflow-x-auto max-md:[grid-auto-columns:100%] max-md:[&>*]:snap-start",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
};
