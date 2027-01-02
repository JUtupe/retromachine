import type { OrganizationResponse } from "shared/model/organization/organization.response";
import type { OrganizationWithLogoId } from "../organization-logo";

export const toOrganizationResponse = (
  organization: OrganizationWithLogoId,
): OrganizationResponse => ({
  id: organization.id,
  name: organization.name,
  slug: organization.slug,
  logo_id: organization.Logo?.id ?? null,
});
