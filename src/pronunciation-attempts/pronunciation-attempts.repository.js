import prisma from '../db/prisma.js';
import { PronunciationError } from './pronunciation-attempts.domain.js';
import { recordPronunciationProgressInTx } from '../progress/progress.service.js';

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

export async function findActivityForPronunciation(activityId) {
  return prisma.activity.findUnique({
    where: { id: activityId },
    select: {
      id: true,
      is_published: true,
      activity_type: true,
      letter_id: true,
      letter: {
        select: {
          id: true,
          planet_id: true,
        },
      },
      level: {
        select: {
          id: true,
          is_published: true,
          learning_path: {
            select: {
              is_published: true,
            },
          },
        },
      },
      target_words: {
        select: {
          id: true,
          lexicon_key: true,
        },
      },
    },
  });
}

export async function createAttemptAndRecordProgress({
  childId,
  sessionId,
  planetId,
  letterId,
  activityId,
  wordId,
  outcome,
  score,
  passThreshold,
  evaluationDetails,
}) {
  // attempt_no is scoped to one activity within one session. Locking the active
  // session row serializes concurrent attempts and guards against session closure
  // while AI evaluation is in flight. Retrying the full transaction handles any
  // remaining P2002 race cleanly without reusing an aborted transaction.
  const maxRetries = 5;

  for (let retry = 0; retry < maxRetries; retry += 1) {
    try {
      return await prisma.$transaction(async (tx) => {
        const activeSession = await tx.learningSession.updateMany({
          where: {
            id: sessionId,
            child_id: childId,
            status: 'IN_PROGRESS',
          },
          data: {
            status: 'IN_PROGRESS',
          },
        });

        if (activeSession.count === 0) {
          throw new PronunciationError('The learning session is not active.', {
            statusCode: 409,
            code: 'SESSION_NOT_ACTIVE',
          });
        }

        const latestAttempt = await tx.pronunciationAttempt.aggregate({
          where: {
            session_id: sessionId,
            activity_id: activityId,
          },
          _max: { attempt_no: true },
        });

        const attemptNo = (latestAttempt._max.attempt_no ?? 0) + 1;

        const attempt = await tx.pronunciationAttempt.create({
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

        const progress = await recordPronunciationProgressInTx(tx, {
          childId,
          planetId,
          letterId,
          activityId,
          isPassed: outcome === 'CORRECT',
        });

        return { attempt, progress };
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
