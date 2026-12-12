-- AlterTable
-- SET NOT NULL runs first: if the tier backfill was forgotten, the migration
-- fails here while "rating" still exists, so the backfill can still be run.
ALTER TABLE "notes" ALTER COLUMN "tier" SET NOT NULL;

ALTER TABLE "notes" DROP COLUMN "rating";
