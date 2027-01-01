import type React from "react";
import { useTranslation } from "react-i18next";
import type { UserRole } from "shared/model/user/user.role";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface RoleSelectProps {
  role: UserRole;
  /** Roles above it cannot be given. */
  maxRole: UserRole;
  label: string;
  /** Without it the role is read-only. */
  onRoleChange?: (role: UserRole) => void;
}

export const RoleSelect: React.FC<RoleSelectProps> = ({
  role,
  maxRole,
  label,
  onRoleChange,
}) => {
  const { t } = useTranslation("team");

  return (
    <Select
      value={role}
      onValueChange={(value) => value && onRoleChange?.(value)}
      itemToStringLabel={(role) => t(`roles.${role}`)}
    >
      <SelectTrigger
        disabled={!onRoleChange}
        aria-label={label}
        data-testid="member-role-select"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ROLES_HIERARCHY.map((role) => (
          <SelectItem
            key={role}
            value={role}
            disabled={hasHigherRole(maxRole, role)}
          >
            {t(`roles.${role}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

const ROLES_HIERARCHY: UserRole[] = ["OWNER", "ADMIN", "USER"];

/** Whether `second` is above `first`. */
export const hasHigherRole = (first: UserRole, second: UserRole): boolean => {
  const firstIndex = ROLES_HIERARCHY.indexOf(first);
  const secondIndex = ROLES_HIERARCHY.indexOf(second);

  if (firstIndex === -1 || secondIndex === -1) {
    throw new Error(`Unknown role: ${firstIndex === -1 ? first : second}`);
  }

  return firstIndex > secondIndex;
};
