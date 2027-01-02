import type React from "react";
import { getLogoUrl } from "@/api/Organization.service";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface OrganizationLogoProps {
  name: string;
  logoId: string | null;
  className?: string;
}

/**
 * The logo in a square, or the first letter of the name. The name has to be
 * written next to it, so screen readers skip the picture.
 */
export const OrganizationLogo: React.FC<OrganizationLogoProps> = ({
  name,
  logoId,
  className,
}) => (
  <Avatar
    aria-hidden
    className={cn("size-10 rounded-lg after:rounded-lg", className)}
  >
    {logoId && (
      // White also in the dark theme: most logos are drawn for a light page.
      <AvatarImage
        src={getLogoUrl(logoId)}
        alt=""
        className={"rounded-lg bg-white object-contain p-1"}
      />
    )}
    <AvatarFallback className={"rounded-lg font-semibold"}>
      {Array.from(name.trim())[0]?.toLocaleUpperCase() ?? "?"}
    </AvatarFallback>
  </Avatar>
);
