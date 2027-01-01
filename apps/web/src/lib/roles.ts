import type { UserRole } from "shared/model/user/user.role";

/** From the highest. */
export const ROLES_HIERARCHY: UserRole[] = ["OWNER", "ADMIN", "USER"];

/** Whether `second` is above `first`. */
export const hasHigherRole = (first: UserRole, second: UserRole): boolean => {
  const firstIndex = ROLES_HIERARCHY.indexOf(first);
  const secondIndex = ROLES_HIERARCHY.indexOf(second);

  if (firstIndex === -1 || secondIndex === -1) {
    throw new Error(`Unknown role: ${firstIndex === -1 ? first : second}`);
  }

  return firstIndex > secondIndex;
};
