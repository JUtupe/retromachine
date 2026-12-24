import React, { useId } from "react";

interface SummarySectionProps {
  title: string;
  hint?: string;
  children: React.ReactNode;
  "data-testid"?: string;
}

export const SummarySection: React.FC<SummarySectionProps> = ({
  title,
  hint,
  children,
  "data-testid": testId,
}) => {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      data-testid={testId}
      className={"flex min-w-0 flex-col gap-3"}
    >
      <div>
        <h2 id={titleId} className={"m-0 text-xl font-semibold"}>
          {title}
        </h2>
        {hint && <p className={"m-0 text-sm text-muted-foreground"}>{hint}</p>}
      </div>
      {children}
    </section>
  );
};
