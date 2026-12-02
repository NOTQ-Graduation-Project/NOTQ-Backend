/*
  Warnings:

  - A unique constraint covering the columns `[level_id,sequence_no]` on the table `activity` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "activity" ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "is_published" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "level_id" UUID,
ADD COLUMN     "title" TEXT,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "letter_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "child_questionnaire" ALTER COLUMN "updated_at" DROP DEFAULT;

-- CreateTable
CREATE TABLE "learning_path" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_path_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "level" (
    "id" UUID NOT NULL,
    "learning_path_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "sequence_no" INTEGER NOT NULL,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "level_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "learning_path_is_published_display_order_idx" ON "learning_path"("is_published", "display_order");

-- CreateIndex
CREATE INDEX "level_learning_path_id_is_published_sequence_no_idx" ON "level"("learning_path_id", "is_published", "sequence_no");

-- CreateIndex
CREATE UNIQUE INDEX "level_learning_path_id_sequence_no_key" ON "level"("learning_path_id", "sequence_no");

-- CreateIndex
CREATE INDEX "activity_level_id_is_published_sequence_no_idx" ON "activity"("level_id", "is_published", "sequence_no");

-- CreateIndex
CREATE UNIQUE INDEX "activity_level_id_sequence_no_key" ON "activity"("level_id", "sequence_no");

-- AddForeignKey
ALTER TABLE "level" ADD CONSTRAINT "level_learning_path_id_fkey" FOREIGN KEY ("learning_path_id") REFERENCES "learning_path"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity" ADD CONSTRAINT "activity_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "level"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
