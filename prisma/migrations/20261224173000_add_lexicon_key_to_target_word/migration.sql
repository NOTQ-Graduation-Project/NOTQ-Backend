-- AlterTable
ALTER TABLE "target_word" ADD COLUMN "lexicon_key" TEXT NOT NULL;

-- DropEnum
DROP TYPE IF EXISTS "QualityStatus";
