-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "organization_id" TEXT,
ADD COLUMN     "slug" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "organization_id" TEXT,
ADD COLUMN     "organization_role" "Role";

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_slug_key" ON "Organization"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Team_organization_id_slug_key" ON "Team"("organization_id", "slug");

-- CreateIndex
CREATE INDEX "User_organization_id_idx" ON "User"("organization_id");

-- AddForeignKey
ALTER TABLE "Team" ADD CONSTRAINT "Team_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Prisma cannot describe these rules, so they are written by hand.
-- A team has a slug exactly when it belongs to an organization.
ALTER TABLE "Team" ADD CONSTRAINT "Team_organization_check" CHECK (("organization_id" IS NULL) = ("slug" IS NULL));

-- A user has a role exactly when they belong to an organization.
ALTER TABLE "User" ADD CONSTRAINT "User_organization_check" CHECK (("organization_id" IS NULL) = ("organization_role" IS NULL));
