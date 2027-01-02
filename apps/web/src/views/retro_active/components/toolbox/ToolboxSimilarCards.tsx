import { Layers2Icon, Undo2Icon } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useRetro } from "@/context/retro/RetroContext.hook";

/** Puts similar cards next to each other, for everyone in the room. */
export const ToolboxSimilarCards: React.FC = () => {
  const { t } = useTranslation("retro");
  const {
    suggestions,
    suggestionReveal,
    isSuggesting,
    suggestGroups,
    clearSuggestions,
    skipReveal,
  } = useRetro();

  const getAction = () => {
    if (isSuggesting) {
      return {
        icon: <Spinner className="size-5" />,
        label: t("group.suggestions.searching"),
      };
    }
    if (suggestionReveal) {
      const { total, queue } = suggestionReveal;
      return {
        icon: (
          <span className="font-mono text-sm font-semibold">
            {`${total - queue.length + 1}/${total}`}
          </span>
        ),
        label: t("group.suggestions.skip"),
        onClick: skipReveal,
      };
    }
    if (suggestions.length > 0) {
      return {
        icon: <Undo2Icon className="size-5" />,
        label: t("group.suggestions.clear"),
        onClick: clearSuggestions,
      };
    }
    return {
      icon: <Layers2Icon className="size-5" />,
      label: t("group.suggestions.find"),
      onClick: suggestGroups,
    };
  };
  const { icon, label, onClick } = getAction();

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            className="flex size-full flex-col gap-1 bg-accent px-1 text-xs leading-tight whitespace-normal text-accent-foreground"
            aria-label={label}
            disabled={!onClick}
            data-testid="similar-cards"
            onClick={onClick}
          />
        }
      >
        {icon}
        <span className="max-sm:hidden">{label}</span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
};
