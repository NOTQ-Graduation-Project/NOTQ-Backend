import prisma from '../db/prisma.js';

export const findChild = (childId) => prisma.childProfile.findUnique({
  where: { id: childId },
  select: { id: true, parent_id: true },
});

export const findPlanetsWithChildProgress = (childId) => prisma.planet.findMany({
  orderBy: { planet_no: 'asc' },
  select: {
    id: true,
    planet_no: true,
    letters: {
      select: {
        progress: {
          where: { child_id: childId },
          select: { star_awarded_at: true },
        },
      },
    },
  },
});
