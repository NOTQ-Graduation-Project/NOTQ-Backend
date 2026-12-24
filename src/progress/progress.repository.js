import prisma from '../db/prisma.js';

export const publishedActivityWhere = {
  is_published: true,
  OR: [
    { level_id: null },
    {
      level: {
        is: {
          is_published: true,
          learning_path: {
            is: { is_published: true },
          },
        },
      },
    },
  ],
};

export const findChild = (childId) =>
  prisma.childProfile.findUnique({
    where: { id: childId },
    select: { id: true, parent_id: true },
  });

export const findPublishedCurriculumWithChildProgress = (childId, client = prisma) =>
  client.planet.findMany({
    orderBy: { planet_no: 'asc' },
    select: {
      id: true,
      planet_no: true,
      name: true,
      letters: {
        orderBy: [{ letter_order: 'asc' }, { character: 'asc' }],
        select: {
          id: true,
          character: true,
          phoneme: true,
          letter_order: true,
          activities: {
            where: publishedActivityWhere,
            orderBy: [{ sequence_no: 'asc' }, { id: 'asc' }],
            select: {
              id: true,
              title: true,
              activity_type: true,
              skill_type: true,
              sequence_no: true,
              completions: {
                where: { child_id: childId },
                select: { completed_at: true },
              },
            },
          },
          progress: {
            where: { child_id: childId },
            select: { star_awarded_at: true },
          },
        },
      },
    },
  });

export async function recordActivityCompletionInTx(tx, { childId, activityId, letterId }) {
  const inserted = await tx.childActivityCompletion.createMany({
    data: [{ child_id: childId, activity_id: activityId }],
    skipDuplicates: true,
  });

  const publishedLetterActivities = await tx.activity.findMany({
    where: {
      letter_id: letterId,
      ...publishedActivityWhere,
    },
    select: {
      id: true,
      completions: {
        where: { child_id: childId },
        select: { id: true },
      },
    },
  });

  const totalPublished = publishedLetterActivities.length;
  const completedPublished = publishedLetterActivities.filter(
    (activity) => (activity.completions?.length ?? 0) > 0,
  ).length;

  const existingLetterProgress = await tx.childLetterProgress.findUnique({
    where: {
      child_id_letter_id: {
        child_id: childId,
        letter_id: letterId,
      },
    },
    select: { star_awarded_at: true },
  });

  const isLetterCompleted = totalPublished > 0 && completedPublished >= totalPublished;
  const starAwardedAt = isLetterCompleted
    ? (existingLetterProgress?.star_awarded_at ?? new Date())
    : null;

  await tx.childLetterProgress.upsert({
    where: {
      child_id_letter_id: {
        child_id: childId,
        letter_id: letterId,
      },
    },
    create: {
      child_id: childId,
      letter_id: letterId,
      activities_completed: completedPublished,
      star_awarded_at: starAwardedAt,
    },
    update: {
      activities_completed: completedPublished,
      star_awarded_at: starAwardedAt,
    },
  });

  return {
    newlyCompleted: inserted.count > 0,
  };
}
