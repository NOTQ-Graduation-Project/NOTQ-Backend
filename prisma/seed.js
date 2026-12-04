import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';
import { PLANETS } from './learning-journey-data.js';

config();

const prisma = new PrismaClient();

const LEARNING_PATH = {
  title: 'تعلم الحروف العربية',
  description: 'مسار تدريبي لتعلم الحروف العربية وممارسة مهارات التعرف والنطق والفهم',
  display_order: 1,
};

const ACTIVITY_TEMPLATES = [
  {
    activity_type: 'LETTER_RECOGNITION',
    skill_type: 'RECOGNITION',
    sequence_no: 1,
    title: 'التعرف على الحرف',
    description: (character) => `نشاط للتعرف على حرف ${character}`,
  },
  {
    activity_type: 'WORD_PRONUNCIATION',
    skill_type: 'PRONUNCIATION',
    sequence_no: 2,
    title: 'نطق الحرف',
    description: (character) => `نشاط لممارسة نطق حرف ${character}`,
  },
  {
    activity_type: 'INTERACTIVE_STORY',
    skill_type: 'COMPREHENSION',
    sequence_no: 3,
    title: 'القصة التفاعلية',
    description: (character) => `قصة تفاعلية مرتبطة بحرف ${character}`,
  },
];

async function findOrCreate(model, where, createData) {
  const existing = await model.findFirst({ where });

  if (existing) {
    return { record: existing, created: false };
  }

  const record = await model.create({ data: createData });

  return { record, created: true };
}

async function main() {
  console.log('Starting NOTQ seed...\n');

  let planetsCreated = 0;
  let lettersCreated = 0;
  let levelsCreated = 0;
  let activitiesCreated = 0;
  let activitiesLinked = 0;

  // 1. Create or find the Learning Path
  const {
    record: learningPath,
    created: pathCreated,
  } = await findOrCreate(
      prisma.learningPath,
      { title: LEARNING_PATH.title },
      {
        title: LEARNING_PATH.title,
        description: LEARNING_PATH.description,
        display_order: LEARNING_PATH.display_order,
        is_published: false,
      },
  );

  console.log(
      `Learning Path: ${learningPath.title} ${
          pathCreated ? '(created)' : '(exists)'
      }`,
  );

  // 2. Create Planets, Levels, Letters, and Activities
  for (const planetDef of PLANETS) {
    // Create or find Planet
    const {
      record: planet,
      created: planetCreated,
    } = await findOrCreate(
        prisma.planet,
        { planet_no: planetDef.planet_no },
        {
          planet_no: planetDef.planet_no,
          name: planetDef.name,
        },
    );

    if (planetCreated) {
      planetsCreated++;
    } else if (planet.name !== planetDef.name) {
      await prisma.planet.update({
        where: { id: planet.id },
        data: { name: planetDef.name },
      });
    }

    console.log(`\nPlanet ${planet.planet_no}: ${planetDef.name}`);

    // Each Planet represents one Level inside the Learning Path
    const levelDescription = `تعلم وممارسة الحروف الموجودة في ${planetDef.name}`;

    const {
      record: level,
      created: levelCreated,
    } = await findOrCreate(
        prisma.level,
        {
          learning_path_id: learningPath.id,
          sequence_no: planetDef.planet_no,
        },
        {
          learning_path_id: learningPath.id,
          title: planetDef.name,
          description: levelDescription,
          sequence_no: planetDef.planet_no,
          is_published: false,
        },
    );

    if (levelCreated) {
      levelsCreated++;
    } else if (
        level.title !== planetDef.name ||
        level.description !== levelDescription
    ) {
      await prisma.level.update({
        where: { id: level.id },
        data: {
          title: planetDef.name,
          description: levelDescription,
        },
      });
    }

    // 3. Create or find Letters
    for (const letterDef of planetDef.letters) {
      let letter = await prisma.letter.findFirst({
        where: { planet_id: planet.id, character: letterDef.character },
      });

      // Migrate the previously seeded Planet 1 form 'أ' to the requested 'ا'
      // in place, preserving its UUID and any activity/progress references.
      if (!letter && planetDef.planet_no === 1 && letterDef.letter_order === 1) {
        letter = await prisma.letter.findFirst({
          where: { planet_id: planet.id, character: 'أ' },
        });
      }

      const letterCreated = !letter;
      if (letterCreated) {
        letter = await prisma.letter.create({
          data: {
            planet_id: planet.id,
            character: letterDef.character,
            letter_order: letterDef.letter_order,
            phoneme: null,
          },
        });
      } else if (
        letter.character !== letterDef.character ||
        letter.letter_order !== letterDef.letter_order
      ) {
        letter = await prisma.letter.update({
          where: { id: letter.id },
          data: {
            character: letterDef.character,
            letter_order: letterDef.letter_order,
          },
        });
      }

      if (letterCreated) {
        lettersCreated++;
      }

      console.log(`  Letter: ${letterDef.character}`);

      // 4. Link Activities to their Letter and Level
      for (const tmpl of ACTIVITY_TEMPLATES) {
        /*
          Each Level contains 4 letters.
          Each letter has 3 activities.

          Example:
          Letter 1: activities 1, 2, 3
          Letter 2: activities 4, 5, 6
          Letter 3: activities 7, 8, 9
          Letter 4: activities 10, 11, 12

          This satisfies:
          @@unique([level_id, sequence_no])
        */

        const activitySequenceNo =
            (letterDef.letter_order - 1) *
            ACTIVITY_TEMPLATES.length +
            tmpl.sequence_no;

        const activityData = {
          level_id: level.id,
          sequence_no: activitySequenceNo,
          activity_type: tmpl.activity_type,
          skill_type: tmpl.skill_type,
        };

        const existingActivity = await prisma.activity.findFirst({
          where: {
            letter_id: letter.id,
            activity_type: tmpl.activity_type,
          },
        });

        const title = `${tmpl.title} - ${letterDef.character}`;
        const description = tmpl.description(letterDef.character);

        if (existingActivity) {
          // Update the existing record instead of creating a duplicate.
          // Preserve existing content_ref and publication status.
          const updateData = { ...activityData };

          if (!existingActivity.title) {
            updateData.title = title;
          }

          if (!existingActivity.description) {
            updateData.description = description;
          }

          await prisma.activity.update({
            where: { id: existingActivity.id },
            data: updateData,
          });

          activitiesLinked++;
        } else {
          await prisma.activity.create({
            data: {
              letter_id: letter.id,
              ...activityData,
              title,
              description,
              content_ref: null,
              is_published: false,
            },
          });

          activitiesCreated++;
        }
      }
    }
  }

  console.log('\nSeed completed successfully:');
  console.log(`Learning Path created: ${pathCreated ? 1 : 0}`);
  console.log(`Planets created:       ${planetsCreated} / 7`);
  console.log(`Levels created:        ${levelsCreated} / 7`);
  console.log(`Letters created:       ${lettersCreated} / 28`);
  console.log(`Activities created:    ${activitiesCreated}`);
  console.log(`Activities linked:     ${activitiesLinked}`);
}

main()
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
