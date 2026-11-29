import { z } from 'zod';

const expressionMethods = [
  'FULL_SENTENCES',
  'SINGLE_WORDS',
  'GESTURES_OR_FACIAL_EXPRESSIONS',
  'WORDS_AND_GESTURES',
];
const conversationFrequencies = ['OFTEN', 'SOMETIMES', 'RARELY', 'NOT_YET'];
const difficultSoundValues = ['S', 'SH', 'Q', 'K', 'L', 'OTHER'];
const speechClarityValues = [
  'EASILY_UNDERSTOOD',
  'SOMETIMES_NEEDS_REPETITION',
  'DIFFICULT_TO_UNDERSTAND',
];
const instructionUnderstandingValues = ['ALWAYS', 'SOMETIMES', 'RARELY', 'NOT_YET'];
const sequentialInstructionValues = ['INDEPENDENTLY', 'WITH_HELP', 'NOT_YET'];
const nameResponseValues = ['YES', 'SOMETIMES', 'NO'];
const speechTherapyHistoryValues = [
  'CURRENTLY_RECEIVING',
  'PREVIOUSLY_RECEIVED',
  'NEVER_RECEIVED',
];

const nullable = (schema) => schema.nullable();

const questionnaireFields = {
    speaksArabic: nullable(z.boolean()),
    expressionMethod: nullable(z.enum(expressionMethods)),
    initiatesConversation: nullable(z.enum(conversationFrequencies)),
    hasSpeechDifficulties: nullable(z.boolean()),
    difficultSounds: z.array(z.enum(difficultSoundValues)).max(difficultSoundValues.length).nullable(),
    otherDifficultSound: nullable(z.string().trim().min(1).max(100)),
    speechClarity: nullable(z.enum(speechClarityValues)),
    understandsSimpleInstructions: nullable(z.enum(instructionUnderstandingValues)),
    followsSequentialInstructions: nullable(z.enum(sequentialInstructionValues)),
    distinguishesSounds: nullable(z.boolean()),
    respondsToName: nullable(z.enum(nameResponseValues)),
    speechTherapyHistory: nullable(z.enum(speechTherapyHistoryValues)),
    hasHearingAssessment: nullable(z.boolean()),
};

const addAnswerConsistencyRules = (schema) => schema.superRefine((answers, context) => {
    if (answers.difficultSounds && new Set(answers.difficultSounds).size !== answers.difficultSounds.length) {
      context.addIssue({
        code: 'custom',
        path: ['difficultSounds'],
        message: 'difficultSounds must not contain duplicate values',
      });
    }

    if (answers.difficultSounds !== undefined
      && answers.otherDifficultSound !== undefined
      && answers.otherDifficultSound !== null
      && !answers.difficultSounds?.includes('OTHER')) {
      context.addIssue({
        code: 'custom',
        path: ['otherDifficultSound'],
        message: 'otherDifficultSound requires OTHER in difficultSounds',
      });
    }
  });

export const questionnaireSchema = addAnswerConsistencyRules(z.object(questionnaireFields).strict());

export const questionnaireUpdateSchema = addAnswerConsistencyRules(
  z.object(questionnaireFields).partial().strict(),
);
