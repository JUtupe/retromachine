import { ConflictException } from "@nestjs/common";
import type {
  OrganizationConflict,
  OrganizationConflictResponse,
} from "shared/model/organization/organization.errors";

export const organizationConflict = (
  error: OrganizationConflict,
  emails?: string[],
) =>
  new ConflictException({
    statusCode: 409,
    error,
    ...(emails ? { emails } : {}),
  } satisfies OrganizationConflictResponse);
