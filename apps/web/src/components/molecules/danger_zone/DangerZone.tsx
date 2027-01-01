import type React from "react";
import { useId } from "react";

interface DangerZoneProps {
  title: string;
  hint: string;
  /** The button with the action. */
  children: React.ReactNode;
}

export const DangerZone: React.FC<DangerZoneProps> = ({
  title,
  hint,
  children,
}) => {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={
        "flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-dashed border-destructive/60 p-3"
      }
    >
      <div className={"flex flex-col"}>
        <h2 id={titleId} className={"font-semibold"}>
          {title}
        </h2>
        <p className={"text-sm text-muted-foreground"}>{hint}</p>
      </div>
      {children}
    </section>
  );
};
