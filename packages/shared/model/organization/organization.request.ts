import { IsIn, IsNotEmpty, IsString, MaxLength } from "class-validator";
import { IsOrganizationSlug } from "../slug.validation";
import type { UserRole } from "../user/user.role";

export const MAX_ORGANIZATION_NAME_LENGTH = 100;

export class OrganizationRequest {
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_ORGANIZATION_NAME_LENGTH)
  name: string;

  @IsOrganizationSlug()
  slug: string;
}

export class OrganizationMemberRequest {
  @IsIn(["USER", "ADMIN", "OWNER"])
  role: UserRole;
}
