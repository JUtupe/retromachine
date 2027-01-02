import { TrashIcon } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import type { TaskResponse } from "shared/model/task/task.response";
import type { UserResponse } from "shared/model/user/user.response";
import {
  Card,
  CardActions,
  CardAuthor,
  CardContent,
  CardMetadataTooltip,
} from "@/components/molecules/card/Card";
import { DraggableCard } from "@/components/molecules/dragndrop/DraggableCard";
import { SortableItem } from "@/components/molecules/dragndrop/SortableItem";
import { Button } from "@/components/ui/button";

interface TaskCardProps {
  task: TaskResponse;
  columnId: string;
  teamUsers: UserResponse[];
  dimmed: boolean;
  onUpdate: (ownerId: string | null, text: string) => void;
  onDelete: () => void;
}

const toCardUser = ({ id, nick, avatar_link }: UserResponse) => ({
  id,
  name: nick,
  avatar: avatar_link,
});

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  columnId,
  teamUsers,
  dimmed,
  onUpdate,
  onDelete,
}) => {
  const { t } = useTranslation("board");
  const owner = teamUsers.find((user) => user.id === task.ownerId);
  const author = owner && toCardUser(owner);

  return (
    <SortableItem id={task.id}>
      <DraggableCard
        parentCardId={null}
        cardId={task.id}
        columnId={columnId}
        previewCards={[{ id: task.id, text: task.text, author }]}
        className={dimmed ? "opacity-30" : ""}
      >
        <Card id={task.id} animatesMoves={false}>
          <CardContent
            text={task.text}
            editable
            onSave={(text: string) => onUpdate(author?.id ?? null, text)}
          />
          <CardAuthor
            author={author}
            teamUsers={teamUsers.map(toCardUser)}
            editable
            onUserChange={(ownerId: string | null) =>
              onUpdate(ownerId, task.text)
            }
          />
          <CardActions>
            <Button
              size={"icon"}
              variant={"destructive"}
              className={
                "transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:group-focus-within/card:opacity-100"
              }
              aria-label={t("deleteTask")}
              data-testid="card-delete"
              onClick={onDelete}
            >
              <TrashIcon className={"size-4"} />
            </Button>

            <CardMetadataTooltip
              createdAt={task.createdAt}
              updatedAt={task.updatedAt}
            />
          </CardActions>
        </Card>
      </DraggableCard>
    </SortableItem>
  );
};
