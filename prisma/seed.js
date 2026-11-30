import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';

config();

const prisma = new PrismaClient();

const PLANETS = [
  {
    planet_no: 1,
    name: 'كوكب الألف',
    letters: [
      { character: 'أ', difficulty_order: 1 },
      { character: 'ب', difficulty_order: 2 },
      { character: 'ت', difficulty_order: 3 },
      { character: 'ث', difficulty_order: 4 },
    ],
  },
  {
    planet_no: 2,
    name: 'كوكب الجيم',
    letters: [
      { character: 'ج', difficulty_order: 1 },
      { character: 'ح', difficulty_order: 2 },
      { character: 'خ', difficulty_order: 3 },
      { character: 'د', difficulty_order: 4 },
    ],
  },
  {
    planet_no: 3,
    name: 'كوكب الذال',
    letters: [
      { character: 'ذ', difficulty_order: 1 },
      { character: 'ر', difficulty_order: 2 },
      { character: 'ز', difficulty_order: 3 },
      { character: 'س', difficulty_order: 4 },
    ],
  },
  {
    planet_no: 4,
    name: 'كوكب الشين',
    letters: [
      { character: 'ش', difficulty_order: 1 },
      { character: 'ص', difficulty_order: 2 },
      { character: 'ض', difficulty_order: 3 },
      { character: 'ط', difficulty_order: 4 },
    ],
  },
  {
    planet_no: 5,
    name: 'كوكب الظاء',
    letters: [
      { character: 'ظ', difficulty_order: 1 },
      { character: 'ع', difficulty_order: 2 },
      { character: 'غ', difficulty_order: 3 },
      { character: 'ف', difficulty_order: 4 },
    ],
  },
  {
    planet_no: 6,
    name: 'كوكب القاف',
    letters: [
      { character: 'ق', difficulty_order: 1 },
      { character: 'ك', difficulty_order: 2 },
      { character: 'ل', difficulty_order: 3 },
      { character: 'م', difficulty_order: 4 },
    ],
  },
  {
    planet_no: 7,
    name: 'كوكب النون',
    letters: [
      { character: 'ن', difficulty_order: 1 },
      { character: 'هـ', difficulty_order: 2 },
      { character: 'و', difficulty_order: 3 },
      { character: 'ي', difficulty_order: 4 },
    ],
  },
];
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
      const {
        record: letter,
        created: letterCreated,
      } = await findOrCreate(
          prisma.letter,
          {
            planet_id: planet.id,
            character: letterDef.character,
          },
          {
            planet_id: planet.id,
            character: letterDef.character,
            difficulty_order: letterDef.difficulty_order,
            phoneme: null,
          },
      );

      if (letterCreated) {
        lettersCreated++;
      } else if (letter.difficulty_order !== letterDef.difficulty_order) {
        await prisma.letter.update({
          where: { id: letter.id },
          data: {
            difficulty_order: letterDef.difficulty_order,
          },
        });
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
            (letterDef.difficulty_order - 1) *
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