export interface TaskResponse {
  id: string;
  ownerId: string | null;
  columnId: string | null;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}
