import * as service from './learning-paths.service.js';

const respond = (key, operation) => async (req, res, next) => {
  try {
    const data = await operation(req.params.childId, req.user.sub, req.params);
    res.json({ success: true, data: { [key]: data } });
  } catch (err) {
    next(err);
  }
};

export const getLearningPaths = respond(
  'learningPaths',
  (childId, parentId) => service.getLearningPaths(childId, parentId),
);

export const getLearningPath = respond(
  'learningPath',
  (childId, parentId, { pathId }) => service.getLearningPath(childId, parentId, pathId),
);

export const getLevels = respond(
  'levels',
  (childId, parentId, { pathId }) => service.getLevels(childId, parentId, pathId),
);

export const getActivities = respond(
  'activities',
  (childId, parentId, { levelId }) => service.getActivities(childId, parentId, levelId),
);
