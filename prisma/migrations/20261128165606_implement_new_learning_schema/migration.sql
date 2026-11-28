/*
  Warnings:

  - You are about to drop the column `level_id` on the `activity` table. All the data in the column will be lost.
  - You are about to drop the column `target_word` on the `activity` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `activity` table. All the data in the column will be lost.
  - You are about to drop the `analysis_result` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `attempt` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `audio_recording` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `child` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `level` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `letter_id` to the `activity` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('LETTER_RECOGNITION', 'WORD_PRONUNCIATION', 'INTERACTIVE_STORY');

-- CreateEnum
CREATE TYPE "SkillType" AS ENUM ('RECOGNITION', 'PRONUNCIATION', 'COMPREHENSION');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "QualityStatus" AS ENUM ('VALID', 'INVALID');

-- CreateEnum
CREATE TYPE "OutcomeStatus" AS ENUM ('CORRECT', 'INCORRECT', 'INCONCLUSIVE');

-- DropForeignKey
ALTER TABLE "activity" DROP CONSTRAINT "activity_level_id_fkey";

-- DropForeignKey
ALTER TABLE "analysis_result" DROP CONSTRAINT "analysis_result_attempt_id_fkey";

-- DropForeignKey
ALTER TABLE "attempt" DROP CONSTRAINT "attempt_activity_id_fkey";

-- DropForeignKey
ALTER TABLE "attempt" DROP CONSTRAINT "attempt_child_id_fkey";

-- DropForeignKey
ALTER TABLE "audio_recording" DROP CONSTRAINT "audio_recording_attempt_id_fkey";

-- DropForeignKey
ALTER TABLE "child" DROP CONSTRAINT "child_current_level_id_fkey";

-- DropForeignKey
ALTER TABLE "child" DROP CONSTRAINT "child_parent_id_fkey";

-- AlterTable
ALTER TABLE "activity" DROP COLUMN "level_id",
DROP COLUMN "target_word",
DROP COLUMN "type",
ADD COLUMN     "activity_type" "ActivityType",
ADD COLUMN     "content_ref" TEXT,
ADD COLUMN     "letter_id" UUID NOT NULL,
ADD COLUMN     "sequence_no" INTEGER,
ADD COLUMN     "skill_type" "SkillType";

-- DropTable
DROP TABLE "analysis_result";

-- DropTable
DROP TABLE "attempt";

-- DropTable
DROP TABLE "audio_recording";

-- DropTable
DROP TABLE "child";

-- DropTable
DROP TABLE "level";

-- CreateTable
CREATE TABLE "child_profile" (
    "id" UUID NOT NULL,
    "parent_id" UUID NOT NULL,
    "display_name" TEXT NOT NULL,
    "date_of_birth" DATE,
    "screen_time_enabled" BOOLEAN NOT NULL DEFAULT true,
    "daily_limit_minutes" INTEGER,

    CONSTRAINT "child_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "planet" (
    "id" UUID NOT NULL,
    "planet_no" INTEGER NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "planet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "letter" (
    "id" UUID NOT NULL,
    "planet_id" UUID NOT NULL,
    "character" TEXT NOT NULL,
    "phoneme" TEXT,
    "difficulty_order" INTEGER,

    CONSTRAINT "letter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "target_word" (
    "id" UUID NOT NULL,
    "activity_id" UUID NOT NULL,
    "word_text" TEXT NOT NULL,
    "model_audio_ref" TEXT,

    CONSTRAINT "target_word_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_session" (
    "id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMP(3),
    "status" "SessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',

    CONSTRAINT "learning_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pronunciation_attempt" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "activity_id" UUID NOT NULL,
    "word_id" UUID,
    "recording_url" TEXT,
    "quality_status" "QualityStatus" NOT NULL,
    "outcome" "OutcomeStatus",
    "score" DOUBLE PRECISION,
    "confidence" DOUBLE PRECISION,
    "attempt_no" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pronunciation_attempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "child_letter_progress" (
    "id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "letter_id" UUID NOT NULL,
    "activities_completed" INTEGER NOT NULL DEFAULT 0,
    "star_awarded_at" TIMESTAMP(3),

    CONSTRAINT "child_letter_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "child_activity_completion" (
    "id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "activity_id" UUID NOT NULL,
    "completed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "child_activity_completion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "child_profile_parent_id_idx" ON "child_profile"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "planet_planet_no_key" ON "planet"("planet_no");

-- CreateIndex
CREATE INDEX "letter_planet_id_idx" ON "letter"("planet_id");

-- CreateIndex
CREATE INDEX "target_word_activity_id_idx" ON "target_word"("activity_id");

-- CreateIndex
CREATE INDEX "learning_session_child_id_idx" ON "learning_session"("child_id");

-- CreateIndex
CREATE INDEX "pronunciation_attempt_session_id_idx" ON "pronunciation_attempt"("session_id");

-- CreateIndex
CREATE INDEX "pronunciation_attempt_activity_id_idx" ON "pronunciation_attempt"("activity_id");

-- CreateIndex
CREATE INDEX "pronunciation_attempt_word_id_idx" ON "pronunciation_attempt"("word_id");

-- CreateIndex
CREATE UNIQUE INDEX "child_letter_progress_child_id_letter_id_key" ON "child_letter_progress"("child_id", "letter_id");

-- CreateIndex
CREATE UNIQUE INDEX "child_activity_completion_child_id_activity_id_key" ON "child_activity_completion"("child_id", "activity_id");

-- CreateIndex
CREATE INDEX "activity_letter_id_idx" ON "activity"("letter_id");

-- AddForeignKey
ALTER TABLE "child_profile" ADD CONSTRAINT "child_profile_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "parent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "letter" ADD CONSTRAINT "letter_planet_id_fkey" FOREIGN KEY ("planet_id") REFERENCES "planet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity" ADD CONSTRAINT "activity_letter_id_fkey" FOREIGN KEY ("letter_id") REFERENCES "letter"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "target_word" ADD CONSTRAINT "target_word_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_session" ADD CONSTRAINT "learning_session_child_id_fkey" FOREIGN KEY ("child_id") REFERENCES "child_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pronunciation_attempt" ADD CONSTRAINT "pronunciation_attempt_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "learning_session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pronunciation_attempt" ADD CONSTRAINT "pronunciation_attempt_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pronunciation_attempt" ADD CONSTRAINT "pronunciation_attempt_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "target_word"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_letter_progress" ADD CONSTRAINT "child_letter_progress_child_id_fkey" FOREIGN KEY ("child_id") REFERENCES "child_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_letter_progress" ADD CONSTRAINT "child_letter_progress_letter_id_fkey" FOREIGN KEY ("letter_id") REFERENCES "letter"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_activity_completion" ADD CONSTRAINT "child_activity_completion_child_id_fkey" FOREIGN KEY ("child_id") REFERENCES "child_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_activity_completion" ADD CONSTRAINT "child_activity_completion_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
