import {
  IsNotIn,
  IsString,
  Length,
  Matches,
  ValidateBy,
} from "class-validator";
import {
  isReservedOrganizationSlug,
  MAX_ORGANIZATION_SLUG_LENGTH,
  MAX_TEAM_SLUG_LENGTH,
  MIN_ORGANIZATION_SLUG_LENGTH,
  RESERVED_TEAM_SLUGS,
  SLUG_PATTERN,
} from "./slug";

const all =
  (...decorators: PropertyDecorator[]): PropertyDecorator =>
  (target, property) => {
    for (const decorate of decorators) decorate(target, property);
  };

export const IsOrganizationSlug = () =>
  all(
    IsString(),
    Length(MIN_ORGANIZATION_SLUG_LENGTH, MAX_ORGANIZATION_SLUG_LENGTH),
    Matches(SLUG_PATTERN),
    ValidateBy({
      name: "isFreeForOrganizations",
      validator: {
        validate: (slug) => !isReservedOrganizationSlug(slug),
        defaultMessage: () => "$property is reserved",
      },
    }),
  );

export const IsTeamSlug = () =>
  all(
    IsString(),
    Length(1, MAX_TEAM_SLUG_LENGTH),
    Matches(SLUG_PATTERN),
    IsNotIn([...RESERVED_TEAM_SLUGS]),
  );
