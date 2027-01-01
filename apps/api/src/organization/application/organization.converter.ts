import type { Organization } from "generated/prisma/client";
import type { OrganizationResponse } from "shared/model/organization/organization.response";

export const toOrganizationResponse = (
  organization: Organization,
): OrganizationResponse => ({
  id: organization.id,
  name: organization.name,
  slug: organization.slug,
});
