import type { board as plBoard } from "@/i18n/locales/pl/board";
import type { Translation } from "@/i18n/translation";

export const board = {
  onlyMyTasks: "Only my tasks",
  addTask: "Add task",
  deleteTask: "Delete task",
  emptyTitle: "Blank tape",
  emptyDescription:
    "There are no tasks on the board. Action points from your retros will land here on their own, and you can also add a task by hand.",
  edit: {
    title: "Edit board",
    description:
      "Drag columns to change their order. Action points from retros go to the first column (the one with a dashed border). You can have up to {{max}} columns.",
    addColumn: "New column",
    save: "Save board",
    saved: "Board saved",
  },
} as const satisfies Translation<typeof plBoard, "en">;
