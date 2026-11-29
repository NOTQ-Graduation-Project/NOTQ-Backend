CREATE TYPE "ExpressionMethod" AS ENUM ('FULL_SENTENCES', 'SINGLE_WORDS', 'GESTURES_OR_FACIAL_EXPRESSIONS', 'WORDS_AND_GESTURES');

CREATE TYPE "ConversationFrequency" AS ENUM ('OFTEN', 'SOMETIMES', 'RARELY', 'NOT_YET');

CREATE TYPE "SpeechClarity" AS ENUM ('EASILY_UNDERSTOOD', 'SOMETIMES_NEEDS_REPETITION', 'DIFFICULT_TO_UNDERSTAND');

CREATE TYPE "InstructionUnderstanding" AS ENUM ('ALWAYS', 'SOMETIMES', 'RARELY', 'NOT_YET');

CREATE TYPE "SequentialInstructionAbility" AS ENUM ('INDEPENDENTLY', 'WITH_HELP', 'NOT_YET');

CREATE TYPE "NameResponse" AS ENUM ('YES', 'SOMETIMES', 'NO');

CREATE TYPE "SpeechTherapyHistory" AS ENUM ('CURRENTLY_RECEIVING', 'PREVIOUSLY_RECEIVED', 'NEVER_RECEIVED');

CREATE TYPE "QuestionnaireStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'SKIPPED');

CREATE TABLE "child_questionnaire" (
    "id" UUID NOT NULL,
    "child_id" UUID NOT NULL,
    "speaks_arabic" BOOLEAN,
    "expression_method" "ExpressionMethod",
    "initiates_conversation" "ConversationFrequency",
    "has_speech_difficulties" BOOLEAN,
    "difficult_sounds" JSONB,
    "other_difficult_sound" TEXT,
    "speech_clarity" "SpeechClarity",
    "understands_simple_instructions" "InstructionUnderstanding",
    "follows_sequential_instructions" "SequentialInstructionAbility",
    "distinguishes_sounds" BOOLEAN,
    "responds_to_name" "NameResponse",
    "speech_therapy_history" "SpeechTherapyHistory",
    "has_hearing_assessment" BOOLEAN,
    "status" "QuestionnaireStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "child_questionnaire_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "child_questionnaire_child_id_key" ON "child_questionnaire"("child_id");

ALTER TABLE "child_questionnaire" ADD CONSTRAINT "child_questionnaire_child_id_fkey" FOREIGN KEY ("child_id") REFERENCES "child_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
