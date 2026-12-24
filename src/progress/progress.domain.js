export function roundPercentage(completed, total) {
  if (!total || total <= 0) {
    return 0;
  }

  return Math.round((completed / total) * 10000) / 100;
}

export function buildChildProgressOverview({ childId, planets }) {
  const mappedPlanets = [];

  for (const planet of planets ?? []) {
    const mappedLetters = [];

    for (const letter of planet.letters ?? []) {
      const rawActivities = letter.activities ?? [];
      if (rawActivities.length === 0) {
        continue;
      }

      const activities = rawActivities.map((activity) => {
        const completedAt = activity.completions?.[0]?.completed_at ?? null;
        return {
          activityId: activity.id,
          title: activity.title ?? null,
          activityType: activity.activity_type ?? null,
          skillType: activity.skill_type ?? null,
          sequenceNo: activity.sequence_no,
          isCompleted: completedAt !== null,
          completedAt,
        };
      });

      const totalActivities = activities.length;
      const completedActivities = activities.filter((activity) => activity.isCompleted).length;
      const isCompleted = totalActivities > 0 && completedActivities === totalActivities;

      mappedLetters.push({
        letterId: letter.id,
        character: letter.character,
        phoneme: letter.phoneme ?? null,
        letterOrder: letter.letter_order ?? null,
        totalActivities,
        completedActivities,
        completionPercentage: roundPercentage(completedActivities, totalActivities),
        isCompleted,
        starAwardedAt: isCompleted ? (letter.progress?.[0]?.star_awarded_at ?? null) : null,
        activities,
      });
    }

    if (mappedLetters.length === 0) {
      continue;
    }

    const totalLetters = mappedLetters.length;
    const completedLetters = mappedLetters.filter((letter) => letter.isCompleted).length;
    const totalActivities = mappedLetters.reduce((sum, letter) => sum + letter.totalActivities, 0);
    const completedActivities = mappedLetters.reduce(
      (sum, letter) => sum + letter.completedActivities,
      0,
    );

    mappedPlanets.push({
      planetId: planet.id,
      planetNo: planet.planet_no,
      name: planet.name,
      totalLetters,
      completedLetters,
      totalActivities,
      completedActivities,
      completionPercentage: roundPercentage(completedActivities, totalActivities),
      isCompleted: totalLetters > 0 && completedLetters === totalLetters,
      letters: mappedLetters,
    });
  }

  const totalPlanets = mappedPlanets.length;
  const completedPlanets = mappedPlanets.filter((planet) => planet.isCompleted).length;
  const totalLetters = mappedPlanets.reduce((sum, planet) => sum + planet.totalLetters, 0);
  const completedLetters = mappedPlanets.reduce((sum, planet) => sum + planet.completedLetters, 0);
  const totalActivities = mappedPlanets.reduce((sum, planet) => sum + planet.totalActivities, 0);
  const completedActivities = mappedPlanets.reduce(
    (sum, planet) => sum + planet.completedActivities,
    0,
  );

  return {
    childId,
    overall: {
      totalPlanets,
      completedPlanets,
      totalLetters,
      completedLetters,
      totalActivities,
      completedActivities,
      completionPercentage: roundPercentage(completedActivities, totalActivities),
    },
    planets: mappedPlanets,
  };
}

export function extractAttemptProgressSummary({
  overview,
  planetId,
  letterId,
  activityId,
  newlyCompleted,
}) {
  const planet = overview.planets.find((item) => item.planetId === planetId) ?? null;
  const letter = planet?.letters.find((item) => item.letterId === letterId) ?? null;
  const activity = letter?.activities.find((item) => item.activityId === activityId) ?? null;

  return {
    activityId,
    activityCompleted: activity?.isCompleted ?? false,
    newlyCompleted: Boolean(newlyCompleted),
    completedAt: activity?.completedAt ?? null,
    letter: letter
      ? {
          letterId: letter.letterId,
          character: letter.character,
          completedActivities: letter.completedActivities,
          totalActivities: letter.totalActivities,
          completionPercentage: letter.completionPercentage,
          isCompleted: letter.isCompleted,
          starAwardedAt: letter.starAwardedAt,
        }
      : null,
    planet: planet
      ? {
          planetId: planet.planetId,
          planetNo: planet.planetNo,
          completedLetters: planet.completedLetters,
          totalLetters: planet.totalLetters,
          completedActivities: planet.completedActivities,
          totalActivities: planet.totalActivities,
          completionPercentage: planet.completionPercentage,
          isCompleted: planet.isCompleted,
        }
      : null,
    overall: overview.overall,
  };
}
