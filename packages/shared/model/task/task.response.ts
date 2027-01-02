export interface TaskResponse {
  id: string;
  ownerId: string | null;
  columnId: string | null;
  /** The place in the column, see task.order.ts. */
  order: number;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}
