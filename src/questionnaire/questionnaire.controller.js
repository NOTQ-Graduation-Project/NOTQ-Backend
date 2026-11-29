import prisma from '../db/prisma.js';
import { Prisma } from '@prisma/client';
import { questionnaireUpdateSchema } from './questionnaire.schema.js';

const answerFields = {
  speaksArabic: 'speaks_arabic',
  expressionMethod: 'expression_method',
  initiatesConversation: 'initiates_conversation',
  hasSpeechDifficulties: 'has_speech_difficulties',
  difficultSounds: 'difficult_sounds',
  otherDifficultSound: 'other_difficult_sound',
  speechClarity: 'speech_clarity',
  understandsSimpleInstructions: 'understands_simple_instructions',
  followsSequentialInstructions: 'follows_sequential_instructions',
  distinguishesSounds: 'distinguishes_sounds',
  respondsToName: 'responds_to_name',
  speechTherapyHistory: 'speech_therapy_history',
  hasHearingAssessment: 'has_hearing_assessment',
};

const requiredAnswerFields = Object.keys(answerFields);

const error = (message, statusCode) => Object.assign(new Error(message), { statusCode });

const validateChildId = (childId) => {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(childId)) {
    throw error('childId must be a valid UUID', 422);
  }
};

const getOwnedChild = async (childId, parentId) => {
  validateChildId(childId);
  const child = await prisma.childProfile.findUnique({ where: { id: childId } });
  if (!child) throw error('Child not found', 404);
  if (child.parent_id !== parentId) throw error('You do not have access to this child', 403);
  return child;
};

const validateOrThrow = (schema, value) => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw error(result.error.issues.map((issue) => issue.message).join(', '), 422);
  }
  return result.data;
};

const toQuestionnaireResponse = (questionnaire) => ({
  id: questionnaire.id,
  childId: questionnaire.child_id,
  speaksArabic: questionnaire.speaks_arabic,
  expressionMethod: questionnaire.expression_method,
  initiatesConversation: questionnaire.initiates_conversation,
  hasSpeechDifficulties: questionnaire.has_speech_difficulties,
  difficultSounds: questionnaire.difficult_sounds,
  otherDifficultSound: questionnaire.other_difficult_sound,
  speechClarity: questionnaire.speech_clarity,
  understandsSimpleInstructions: questionnaire.understands_simple_instructions,
  followsSequentialInstructions: questionnaire.follows_sequential_instructions,
  distinguishesSounds: questionnaire.distinguishes_sounds,
  respondsToName: questionnaire.responds_to_name,
  speechTherapyHistory: questionnaire.speech_therapy_history,
  hasHearingAssessment: questionnaire.has_hearing_assessment,
  status: questionnaire.status,
  isCompleted: questionnaire.is_completed,
  completedAt: questionnaire.completed_at,
  createdAt: questionnaire.created_at,
  updatedAt: questionnaire.updated_at,
});

const toDatabaseAnswers = (answers) => Object.fromEntries(
  Object.entries(answers).map(([key, value]) => [
    answerFields[key],
    key === 'difficultSounds' && value === null ? Prisma.JsonNull : value,
  ]),
);

const assertComplete = (questionnaire) => {
  const missing = requiredAnswerFields.filter((field) => {
    const value = questionnaire[answerFields[field]];
    return value === null || value === undefined
      || (field === 'difficultSounds' && questionnaire.has_speech_difficulties && value.length === 0);
  });

  const difficultSounds = questionnaire.difficult_sounds;
  if (!Array.isArray(difficultSounds)) {
    throw error('difficultSounds must be an array', 422);
  }
  if (questionnaire.has_speech_difficulties === false && difficultSounds.length > 0) {
    throw error('difficultSounds must be empty when hasSpeechDifficulties is false', 422);
  }
  if (difficultSounds.includes('OTHER') && !questionnaire.other_difficult_sound) {
    missing.push('otherDifficultSound');
  }
  if (!difficultSounds.includes('OTHER') && questionnaire.other_difficult_sound) {
    throw error('otherDifficultSound requires OTHER in difficultSounds', 422);
  }
  if (missing.length > 0) {
    throw error(`Cannot complete questionnaire; missing required answers: ${[...new Set(missing)].join(', ')}`, 422);
  }
};

export const saveQuestionnaire = async (req, res, next) => {
  try {
    await getOwnedChild(req.params.childId, req.user.sub);
    const answers = validateOrThrow(questionnaireUpdateSchema, req.body);
    if (Object.keys(answers).length === 0) throw error('At least one questionnaire answer is required', 422);

    const data = toDatabaseAnswers(answers);
    const questionnaire = await prisma.childQuestionnaire.upsert({
      where: { child_id: req.params.childId },
      create: { child_id: req.params.childId, ...data },
      update: {
        ...data,
        status: 'IN_PROGRESS',
        is_completed: false,
        completed_at: null,
      },
    });

    res.status(200).json({ success: true, data: { questionnaire: toQuestionnaireResponse(questionnaire) } });
  } catch (err) {
    next(err);
  }
};

export const getQuestionnaire = async (req, res, next) => {
  try {
    await getOwnedChild(req.params.childId, req.user.sub);
    const questionnaire = await prisma.childQuestionnaire.findUnique({
      where: { child_id: req.params.childId },
    });
    if (!questionnaire) throw error('Questionnaire not found', 404);
    res.json({ success: true, data: { questionnaire: toQuestionnaireResponse(questionnaire) } });
  } catch (err) {
    next(err);
  }
};

export const completeQuestionnaire = async (req, res, next) => {
  try {
    await getOwnedChild(req.params.childId, req.user.sub);
    const questionnaire = await prisma.childQuestionnaire.findUnique({
      where: { child_id: req.params.childId },
    });
    if (!questionnaire) throw error('Questionnaire not found', 404);
    assertComplete(questionnaire);

    const completed = await prisma.childQuestionnaire.update({
      where: { child_id: req.params.childId },
      data: { status: 'COMPLETED', is_completed: true, completed_at: new Date() },
    });
    res.json({ success: true, data: { questionnaire: toQuestionnaireResponse(completed) } });
  } catch (err) {
    next(err);
  }
};

export const skipQuestionnaire = async (req, res, next) => {
  try {
    await getOwnedChild(req.params.childId, req.user.sub);
    const questionnaire = await prisma.childQuestionnaire.upsert({
      where: { child_id: req.params.childId },
      create: { child_id: req.params.childId, status: 'SKIPPED' },
      update: { status: 'SKIPPED', is_completed: false, completed_at: null },
    });
    res.json({ success: true, data: { questionnaire: toQuestionnaireResponse(questionnaire) } });
  } catch (err) {
    next(err);
  }
};
