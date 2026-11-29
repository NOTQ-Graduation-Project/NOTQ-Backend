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

const ACTIVITY_TEMPLATES = [
  { activity_type: 'LETTER_RECOGNITION', skill_type: 'RECOGNITION',   sequence_no: 1 },
  { activity_type: 'WORD_PRONUNCIATION',  skill_type: 'PRONUNCIATION', sequence_no: 2 },
  { activity_type: 'INTERACTIVE_STORY',   skill_type: 'COMPREHENSION', sequence_no: 3 },
];

async function findOrCreate(model, where, createData) {
  const existing = await model.findFirst({ where });
  if (existing) return { record: existing, created: false };
  const record = await model.create({ data: createData });
  return { record, created: true };
}

async function main() {
  console.log('🌱 Starting NOTQ seed...\n');

  let planetsCreated = 0;
  let lettersCreated = 0;
  let activitiesCreated = 0;

  for (const planetDef of PLANETS) {
    const { record: planet, created: planetCreated } = await findOrCreate(
      prisma.planet,
      { planet_no: planetDef.planet_no },
      { planet_no: planetDef.planet_no, name: planetDef.name },
    );
    if (planetCreated) planetsCreated++;

    if (!planetCreated && planet.name !== planetDef.name) {
      await prisma.planet.update({
        where: { id: planet.id },
        data: { name: planetDef.name },
      });
    }

    console.log(`  🪐 Planet ${planet.planet_no}: ${planetDef.name} ${planetCreated ? '(created)' : '(exists)'}`);

    for (const letterDef of planetDef.letters) {
      const { record: letter, created: letterCreated } = await findOrCreate(
        prisma.letter,
        { planet_id: planet.id, character: letterDef.character },
        {
          planet_id: planet.id,
          character: letterDef.character,
          difficulty_order: letterDef.difficulty_order,
          phoneme: null,
        },
      );
      if (letterCreated) lettersCreated++;

      console.log(`    ✏️  Letter: ${letter.character} ${letterCreated ? '(created)' : '(exists)'}`);

      for (const tmpl of ACTIVITY_TEMPLATES) {
        const { created: activityCreated } = await findOrCreate(
          prisma.activity,
          { letter_id: letter.id, sequence_no: tmpl.sequence_no },
          {
            letter_id: letter.id,
            activity_type: tmpl.activity_type,
            skill_type: tmpl.skill_type,
            sequence_no: tmpl.sequence_no,
            content_ref: null,
          },
        );
        if (activityCreated) activitiesCreated++;
      }
    }
  }

  console.log('');
  console.log('✅ Seed complete:');
  console.log(`   Planets created:    ${planetsCreated} / 7`);
  console.log(`   Letters created:    ${lettersCreated} / 28`);
  console.log(`   Activities created: ${activitiesCreated} / 84`);
  console.log('');
  console.log('ℹ️  Note: Planet names are placeholders. phoneme and content_ref fields');
  console.log('   are null — replace with team-approved educational content before launch.');
}

main()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
