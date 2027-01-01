import type { Prisma } from "generated/prisma/client";
import {
  MAX_TEAM_SLUG_LENGTH,
  RESERVED_TEAM_SLUGS,
  toSlug,
} from "shared/model/slug";
import { organizationConflict } from "../organization/organization-conflict";

/** For names that leave nothing for a slug, such as a single emoji. */
const FALLBACK = "team";

/** The slug of the name, or the first free one of "name-2", "name-3"... */
export const pickTeamSlug = (name: string, taken: ReadonlySet<string>) => {
  const base = toSlug(name, MAX_TEAM_SLUG_LENGTH) || FALLBACK;
  let slug = base;
  for (
    let number = 2;
    taken.has(slug) || RESERVED_TEAM_SLUGS.includes(slug);
    number++
  ) {
    const suffix = `-${number}`;
    slug =
      base.slice(0, MAX_TEAM_SLUG_LENGTH - suffix.length).replace(/-+$/, "") +
      suffix;
  }
  return slug;
};

/** Needs `lockOrganization`, or somebody else may take the slug. */
export const findFreeTeamSlug = async (
  tx: Prisma.TransactionClient,
  organizationId: string,
  name: string,
) => {
  const teams = await tx.team.findMany({
    where: { organization_id: organizationId },
    select: { slug: true },
  });
  return pickTeamSlug(name, new Set(teams.flatMap(({ slug }) => slug ?? [])));
};

/** Needs `lockOrganization`, or somebody else may take the slug. */
export const assertTeamSlugIsFree = async (
  tx: Prisma.TransactionClient,
  organizationId: string,
  slug: string,
) => {
  const count = await tx.team.count({
    where: { organization_id: organizationId, slug },
  });
  if (count > 0) throw organizationConflict("slug_taken");
};
