import type { organization as plOrganization } from "@/i18n/locales/pl/organization";
import type { Translation } from "@/i18n/translation";

export const organization = {
  create: {
    title: "Create an organization",
    description:
      "An organization keeps teams and their members in one place. An account can be in only one. Your current teams stay outside until you move them.",
    submit: "Create the organization",
    done: "Organization created",
  },
  form: {
    name: "Organization name",
    slug: "Address",
    slugHint:
      "Members of the organization open Retromachine at this address. If you change it, the existing links may stop working.",
    slugReservedHint:
      "This address doesn't work yet. For now, you are reserving it for your organization.",
    slugTooShort:
      "The address needs at least {{min}} characters: letters without accents, digits or hyphens",
    slugReserved: "This address is reserved",
    slugTaken: "This address is already taken",
    tooManyAttempts: "Too many attempts. Try again in a minute.",
  },
  home: {
    outside: "Outside the organization",
    promoTitle: "Running several teams?",
    promoDescription:
      "Gather them in an organization and manage their members in one place.",
  },
  settings: {
    title: "Organization settings",
    saved: "Changes saved",
    loadError: "The members and teams of the organization could not be loaded",
  },
  logo: {
    title: "Logo",
    hint: "PNG, JPG, WebP or SVG, preferably square. Members of the organization and invited people see it.",
    add: "Add a logo",
    change: "Change the logo",
    remove: "Remove the logo",
    saved: "Logo saved",
    removed: "Logo removed",
    unreadable: "The image could not be read. Pick another file.",
    saveError: "The logo could not be saved",
  },
  members: {
    title: "Members ({{count}})",
    you: "{{name}} (you)",
    role: "Role: {{name}}",
    hint: "New people join the organization together with one of its teams.",
    remove: "Remove from the organization: {{name}}",
    removeQuestion: "Remove {{name}} from the organization?",
    removeWarning:
      "They will lose access to all teams of the organization. If they are the only owner of a team, somebody else from that team takes it over.",
    removed: "Removed from the organization: {{name}}",
    roleError: "The role could not be changed",
    removeError: "The person could not be removed from the organization",
  },
  teams: {
    title: "Teams ({{count}})",
    empty: "The organization has no teams yet.",
    people_one: "{{count}} person",
    people_other: "{{count}} people",
    notMember: "Not a member",
    move: "Move an existing team",
    delete: "Delete the team {{name}}",
    deleteQuestion: "Delete the team {{name}}?",
    deleteWarning:
      "The team will be gone together with its retros and tasks. This cannot be undone.",
    deleted: "Team {{name}} deleted",
    deleteError: "The team could not be deleted",
  },
  moving: {
    title: "Move a team to the organization",
    team: "Team",
    open: "Move to the organization",
    description:
      "Everybody in the team becomes a member of the organization {{name}} at once. Its admins will see them on the list.",
    move: "Move",
    done: "Team {{name}} moved",
    error: "The team could not be moved",
    conflict: "These people already belong to another organization:",
    conflictHint:
      "Remove them from the team or ask an admin of that organization to remove them from it.",
  },
  leaving: {
    title: "Leave the organization",
    question: "Leave the organization {{name}}?",
    warning:
      "You will lose access to all its teams. To come back, you will need a new invitation.",
    done: "You are no longer in the organization",
    lastOwner:
      "An organization needs an owner. Give this role to somebody else first.",
  },
  deletion: {
    title: "Delete the organization",
    hint: "The teams and their retros stay, but outside the organization.",
    question: "Delete the organization {{name}}?",
    warning:
      "The teams, retros and tasks stay, but outside the organization. This cannot be undone.",
    done: "Organization deleted",
  },
  invite: {
    joins: "You will also join the organization {{name}}.",
    blocked:
      "This team belongs to the organization {{invited}}, and you are already in the organization {{own}}. An account can be in only one.",
    switchAccount: "Switch account",
    backHome: "Back to your teams",
  },
} as const satisfies Translation<typeof plOrganization, "en">;
