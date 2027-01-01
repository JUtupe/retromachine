import { IsNotIn, IsString, Length, Matches } from "class-validator";
import {
  MAX_ORGANIZATION_SLUG_LENGTH,
  MAX_TEAM_SLUG_LENGTH,
  MIN_ORGANIZATION_SLUG_LENGTH,
  RESERVED_ORGANIZATION_SLUGS,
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
    IsNotIn([...RESERVED_ORGANIZATION_SLUGS]),
  );

export const IsTeamSlug = () =>
  all(
    IsString(),
    Length(1, MAX_TEAM_SLUG_LENGTH),
    Matches(SLUG_PATTERN),
    IsNotIn([...RESERVED_TEAM_SLUGS]),
  );
