// Assumption: this project exports the PrismaClient instance as the default
// export from src/config/prisma.js. Change this import to match your project.
import prisma from '../config/prisma.js';

export async function findChildOwnedByParent({ childId, parentId }) {
  return prisma.childProfile.findFirst({
    where: {
      id: childId,
      parent_id: parentId,
    },
    select: { id: true },
  });
}

export async function findSessionForChild({ sessionId, childId }) {
  return prisma.learningSession.findFirst({
    where: {
      id: sessionId,
      child_id: childId,
    },
    select: {
      id: true,
      status: true,
    },
  });
}

export async function findPublishedActivityAndWord({ activityId, wordId }) {
  const word = await prisma.targetWord.findFirst({
    where: {
      id: wordId,
      activity_id: activityId,
    },
    include: {
      activity: {
        select: {
          id: true,
          is_published: true,
        },
      },
    },
  });

  if (!word || !word.activity?.is_published) {
    return null;
  }

  return {
    activityId: word.activity.id,
    wordId: word.id,
    lexiconKey: word.lexicon_key,
  };
}

export async function createAttemptWithNextNumber({
  sessionId,
  activityId,
  wordId,
  outcome,
  score,
  passThreshold,
  evaluationDetails,
}) {
  // attempt_no is scoped to one activity within one session. The unique
  // constraint @@unique([session_id, activity_id, attempt_no]) is the final
  // protection against two concurrent requests choosing the same number.
  // Retry a small number of times if that race happens.
  const maxRetries = 5;

  for (let retry = 0; retry < maxRetries; retry += 1) {
    const latestAttempt = await prisma.pronunciationAttempt.aggregate({
      where: {
        session_id: sessionId,
        activity_id: activityId,
      },
      _max: { attempt_no: true },
    });

    const attemptNo = (latestAttempt._max.attempt_no ?? 0) + 1;

    try {
      return await prisma.pronunciationAttempt.create({
        data: {
          session_id: sessionId,
          activity_id: activityId,
          word_id: wordId,
          outcome,
          score,
          pass_threshold: passThreshold,
          evaluation_details: evaluationDetails,
          attempt_no: attemptNo,
        },
        select: {
          id: true,
          outcome: true,
          score: true,
          attempt_no: true,
          created_at: true,
        },
      });
    } catch (error) {
      if (error?.code === 'P2002' && retry < maxRetries - 1) {
        continue;
      }

      throw error;
    }
  }

  throw new Error('Could not allocate a unique attempt number.');
}
