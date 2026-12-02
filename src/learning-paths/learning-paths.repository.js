import prisma from '../db/prisma.js';

export const findChild = (childId) => prisma.childProfile.findUnique({
  where: { id: childId },
});

export const findPublishedLearningPaths = () => prisma.learningPath.findMany({
  where: { is_published: true },
  orderBy: [{ display_order: 'asc' }, { id: 'asc' }],
  select: {
    id: true,
    title: true,
    description: true,
    display_order: true,
    created_at: true,
    updated_at: true,
  },
});

export const findPublishedLearningPath = (pathId) => prisma.learningPath.findFirst({
  where: { id: pathId, is_published: true },
});

export const findPublishedLevels = (pathId) => prisma.level.findMany({
  where: { learning_path_id: pathId, is_published: true },
  orderBy: [{ sequence_no: 'asc' }, { id: 'asc' }],
});

export const findPublishedLevel = (levelId) => prisma.level.findFirst({
  where: {
    id: levelId,
    is_published: true,
    learning_path: { is: { is_published: true } },
  },
});

export const findPublishedActivities = (levelId) => prisma.activity.findMany({
  where: { level_id: levelId, is_published: true },
  orderBy: [{ sequence_no: 'asc' }, { id: 'asc' }],
});
