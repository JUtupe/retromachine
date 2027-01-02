-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "order" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- The board keeps the order it had so far: from the oldest task in each column.
-- The step is TASK_ORDER_STEP from packages/shared/model/task/task.order.ts.
UPDATE "Task" SET "order" = "place"."number" * 65536
FROM (
  SELECT "id", row_number() OVER (
    PARTITION BY "team_id", "column_id" ORDER BY "created_at", "id"
  ) AS "number"
  FROM "Task"
) AS "place"
WHERE "Task"."id" = "place"."id";
