import * as repository from './learning-paths.repository.js';

const error = (message, statusCode) => Object.assign(new Error(message), { statusCode });

const requireOwnedChild = async (childId, parentId) => {
  const child = await repository.findChild(childId);

  if (!child) throw error('Child not found', 404);
  if (child.parent_id !== parentId) {
    throw error('You do not have access to this child', 403);
  }
};

export const getLearningPaths = async (childId, parentId) => {
  await requireOwnedChild(childId, parentId);
  return repository.findPublishedLearningPaths();
};

export const getLearningPath = async (childId, parentId, pathId) => {
  await requireOwnedChild(childId, parentId);
  const learningPath = await repository.findPublishedLearningPath(pathId);
  if (!learningPath) throw error('Learning path not found', 404);
  return learningPath;
};

export const getLevels = async (childId, parentId, pathId) => {
  await requireOwnedChild(childId, parentId);
  const learningPath = await repository.findPublishedLearningPath(pathId);
  if (!learningPath) throw error('Learning path not found', 404);
  return repository.findPublishedLevels(pathId);
};

export const getActivities = async (childId, parentId, levelId) => {
  await requireOwnedChild(childId, parentId);
  const level = await repository.findPublishedLevel(levelId);
  if (!level) throw error('Level not found', 404);
  return repository.findPublishedActivities(levelId);
};
