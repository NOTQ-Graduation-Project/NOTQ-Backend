/*
  Warnings:

  - The values [INCONCLUSIVE] on the enum `OutcomeStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `confidence` on the `pronunciation_attempt` table. All the data in the column will be lost.
  - You are about to drop the column `quality_status` on the `pronunciation_attempt` table. All the data in the column will be lost.
  - You are about to drop the column `recording_url` on the `pronunciation_attempt` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[letter_id,sequence_no]` on the table `activity` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[session_id,activity_id,attempt_no]` on the table `pronunciation_attempt` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[activity_id]` on the table `target_word` will be added. If there are existing duplicate values, this will fail.
  - Made the column `letter_id` on table `activity` required. This step will fail if there are existing NULL values in that column.
  - Made the column `sequence_no` on table `activity` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `pass_threshold` to the `pronunciation_attempt` table without a default value. This is not possible if the table is not empty.
  - Made the column `word_id` on table `pronunciation_attempt` required. This step will fail if there are existing NULL values in that column.
  - Made the column `outcome` on table `pronunciation_attempt` required. This step will fail if there are existing NULL values in that column.
  - Made the column `score` on table `pronunciation_attempt` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "OutcomeStatus_new" AS ENUM ('CORRECT', 'INCORRECT');
ALTER TABLE "pronunciation_attempt" ALTER COLUMN "outcome" TYPE "OutcomeStatus_new" USING ("outcome"::text::"OutcomeStatus_new");
ALTER TYPE "OutcomeStatus" RENAME TO "OutcomeStatus_old";
ALTER TYPE "OutcomeStatus_new" RENAME TO "OutcomeStatus";
DROP TYPE "public"."OutcomeStatus_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "pronunciation_attempt" DROP CONSTRAINT "pronunciation_attempt_word_id_fkey";

-- DropIndex
DROP INDEX "target_word_activity_id_idx";

-- AlterTable
ALTER TABLE "activity" ALTER COLUMN "letter_id" SET NOT NULL,
ALTER COLUMN "sequence_no" SET NOT NULL;

-- AlterTable
ALTER TABLE "pronunciation_attempt" DROP COLUMN "confidence",
DROP COLUMN "quality_status",
DROP COLUMN "recording_url",
ADD COLUMN     "evaluation_details" JSONB,
ADD COLUMN     "pass_threshold" DOUBLE PRECISION NOT NULL,
ALTER COLUMN "word_id" SET NOT NULL,
ALTER COLUMN "outcome" SET NOT NULL,
ALTER COLUMN "score" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "activity_letter_id_sequence_no_key" ON "activity"("letter_id", "sequence_no");

-- CreateIndex
CREATE UNIQUE INDEX "pronunciation_attempt_session_id_activity_id_attempt_no_key" ON "pronunciation_attempt"("session_id", "activity_id", "attempt_no");

-- CreateIndex
CREATE UNIQUE INDEX "target_word_activity_id_key" ON "target_word"("activity_id");

-- AddForeignKey
ALTER TABLE "pronunciation_attempt" ADD CONSTRAINT "pronunciation_attempt_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "target_word"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
