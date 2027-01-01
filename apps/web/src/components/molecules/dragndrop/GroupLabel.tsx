import type React from "react";
import { useTranslation } from "react-i18next";

/** Says how many cards a topic has. */
export const GroupLabel: React.FC<{
  count: number;
  "data-testid"?: string;
}> = ({ count, "data-testid": testId }) => {
  const { t } = useTranslation("retro");

  return (
    <span
      className={
        "self-start rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground"
      }
      data-testid={testId}
    >
      {t("group.topicCards", { count })}
    </span>
  );
};
