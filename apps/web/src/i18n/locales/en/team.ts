import type { team as plTeam } from "@/i18n/locales/pl/team";
import type { Translation } from "@/i18n/translation";

export const team = {
  home: {
    emptyTitle: "Radio silence",
    emptyDescription:
      "You are not in any team yet. Start your own or ask someone for an invite link.",
    createTeam: "Create a team",
  },
  card: {
    archive: "Archive",
    notes: "Notes",
    drawPerson: "Draw a person",
    drawPersonShort: "Draw",
    onAir: "On air",
    retroInProgress: "Retro in progress",
    newRetro: "New retro",
    taskList: "Task board",
    planningPoker: "Planning poker",
  },
  draw: {
    title: "Lucky draw",
    description: "Pick a random teammate, just pull the lever",
    settings: "Draw settings",
    settingsHint: "Choose who takes part in the draw",
  },
  form: {
    createTitle: "Create a new team",
    editTitle: "Manage team",
    name: "Team name",
    unsavedLinkHint: "The link will start working once you save the team.",
    members: "Members",
    dangerZone: "Danger zone",
    dangerZoneHint: "This cannot be undone.",
    delete: "Delete team",
  },
  deletion: {
    title: "Delete team",
    question: "Are you sure you want to delete the team {{name}}?",
  },
  toasts: {
    created: "Team created",
    saved: "Changes saved",
    deleted: "Team deleted",
  },
  inviteLink: {
    title: "Invite link",
    copy: "Copy",
    generate: "Generate",
    regenerateQuestion: "Are you sure you want to generate a new link?",
    regenerateWarning: "The old invite link will stop working",
    deleteQuestion: "Are you sure you want to delete the link?",
    deleteWarning: "The invitation will no longer be available",
  },
  members: {
    emailPlaceholder: "Enter an email address...",
    clearEmail: "Clear email",
    remove: "Remove member",
    role: "Role",
    alreadyExists: "Someone with this email address is already in the team",
    addError: "Something went wrong while adding the member",
    roleError: "Something went wrong while changing the role",
    removeError: "Something went wrong while removing the member",
  },
  roles: {
    OWNER: "Owner",
    ADMIN: "Admin",
    USER: "Member",
  },
} as const satisfies Translation<typeof plTeam, "en">;
