import type React from "react";
import { useTranslation } from "react-i18next";
import type { RetroPerson } from "shared/model/retro/retro.response";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";
import { cn } from "@/lib/utils";
import { getPersonName } from "./personName";

interface PersonLabelProps {
  person: RetroPerson;
  size?: "default" | "sm";
  className?: string;
}

export const PersonLabel: React.FC<PersonLabelProps> = ({
  person,
  size = "default",
  className,
}) => {
  const { t } = useTranslation("archive");

  return (
    <span className={cn("flex min-w-0 items-center gap-2", className)}>
      <UserAvatar
        size={size}
        avatarUrl={person.avatar_link}
        name={person.nick}
      />
      <span className={"min-w-0 wrap-break-word"}>
        {getPersonName(person, t)}
      </span>
    </span>
  );
};
