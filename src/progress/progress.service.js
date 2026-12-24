import * as repository from './progress.repository.js';
import {
  buildChildProgressOverview,
  extractAttemptProgressSummary,
} from './progress.domain.js';

const error = (message, statusCode) => Object.assign(new Error(message), { statusCode });

const requireOwnedChild = async (childId, parentId) => {
  const child = await repository.findChild(childId);

  if (!child) {
    throw error('Child not found', 404);
  }

  if (child.parent_id !== parentId) {
    throw error('You do not have access to this child', 403);
  }
};

export async function getChildProgress(childId, parentId) {
  await requireOwnedChild(childId, parentId);

  const planets = await repository.findPublishedCurriculumWithChildProgress(childId);
  return buildChildProgressOverview({ childId, planets });
}

export async function recordPronunciationProgressInTx(
  tx,
  { childId, planetId, letterId, activityId, isPassed },
) {
  let newlyCompleted = false;

  if (isPassed) {
    const completionResult = await repository.recordActivityCompletionInTx(tx, {
      childId,
      activityId,
      letterId,
    });
    newlyCompleted = completionResult.newlyCompleted;
  }

  const planets = await repository.findPublishedCurriculumWithChildProgress(childId, tx);
  const overview = buildChildProgressOverview({ childId, planets });

  return extractAttemptProgressSummary({
    overview,
    planetId,
    letterId,
    activityId,
    newlyCompleted,
  });
}
