-- AlterTable
-- Additive only: nullable-free boolean with a default, so existing rows read false and no data is rewritten.
ALTER TABLE "User" ADD COLUMN "isAdmin" BOOLEAN NOT NULL DEFAULT false;
