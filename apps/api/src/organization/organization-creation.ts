/**
 * Whether people may create organizations here. Off unless it is turned on, and
 * it changes nothing for the organizations that already exist.
 */
export const isOrganizationCreationEnabled = (): boolean =>
  process.env.ORGANIZATION_CREATION_ENABLED === "true";
