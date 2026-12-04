import * as repository from './planets.repository.js';

const error = (message, statusCode) => Object.assign(new Error(message), { statusCode });

const requireOwnedChild = async (childId, parentId) => {
  const child = await repository.findChild(childId);
  if (!child) throw error('Child not found', 404);
  if (child.parent_id !== parentId) {
    throw error('You do not have access to this child', 403);
  }
};

const hasEarnedAllStars = (planet) =>
  planet.letters.length === 4 &&
  planet.letters.every((letter) => letter.progress.some((progress) => progress.star_awarded_at !== null));

export const getChildPlanets = async (childId, parentId) => {
  await requireOwnedChild(childId, parentId);

  const planets = await repository.findPlanetsWithChildProgress(childId);
  const completed = new Map(planets.map((planet) => [planet.planet_no, hasEarnedAllStars(planet)]));

  let unlockedPlanets = 0;
  const completedByOrder = new Map(planets.map((planet) => [planet.planet_no, completed.get(planet.planet_no)]));
  const responsePlanets = planets.map((planet) => {
    const unlocked = planet.planet_no === 1 || completedByOrder.get(planet.planet_no - 1) === true;
    if (unlocked) unlockedPlanets += 1;

    return {
      id: planet.id,
      order: planet.planet_no,
      status: unlocked ? 'Unlocked' : 'Locked',
    };
  });

  return {
    totalPlanets: planets.length,
    unlockedPlanets,
    planets: responsePlanets,
  };
};
