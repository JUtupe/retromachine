-- AlterTable
ALTER TABLE "User" ADD COLUMN     "email_verified" BOOLEAN NOT NULL DEFAULT false;

-- So far anybody could be added to a team by the address of their account, also
-- an unconfirmed one. The real value is saved at the next sign-in, which is at
-- most seven days away, as that is how long a session lasts.
UPDATE "User" SET "email_verified" = true;
