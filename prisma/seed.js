/**
 * NOTQ Idempotent Seed Script
 *
 * Seeds:
 *   - 7 Planets
 *   - 28 Arabic Letters (4 per planet, in Hija'i order)
 *   - 84 Activities (3 per letter: LETTER_RECOGNITION, WORD_PRONUNCIATION, INTERACTIVE_STORY)
 *
 * Safety:
 *   - Uses findFirst + createIfMissing pattern — safe to run multiple times.
 *   - Never deletes user data (parent, child_profile, sessions, attempts, progress).
 *   - Educational content fields (phoneme, model_audio_ref, content_ref) are left null
 *     pending approval of actual pedagogical content.
 *
 * Usage:
 *   npx prisma db seed
 *   node prisma/seed.js
 */

import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';

config();

const prisma = new PrismaClient();

// ─────────────────────────────────────────────
// CONTENT DEFINITIONS
// ─────────────────────────────────────────────

/**
 * 7 planets with their 4 Arabic letters each.
 * Letters are in Hija'i (alphabetical) order.
 *
 * NOTE: Planet names below are illustrative placeholders.
 * Replace with the team-approved Arabic planet names before launch.
 * phoneme fields are intentionally left null — pending phonetic content approval.
 */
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

/**
 * The 3 activity templates every letter gets, in a fixed sequence.
 * content_ref left null — pending approved educational asset references.
 */
const ACTIVITY_TEMPLATES = [
  { activity_type: 'LETTER_RECOGNITION', skill_type: 'RECOGNITION',   sequence_no: 1 },
  { activity_type: 'WORD_PRONUNCIATION',  skill_type: 'PRONUNCIATION', sequence_no: 2 },
  { activity_type: 'INTERACTIVE_STORY',   skill_type: 'COMPREHENSION', sequence_no: 3 },
];

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

/**
 * Find-or-create pattern — idempotent, no dummy-ID hacks.
 * Returns the existing record if found, otherwise creates and returns it.
 */
async function findOrCreate(model, where, createData) {
  const existing = await model.findFirst({ where });
  if (existing) return { record: existing, created: false };
  const record = await model.create({ data: createData });
  return { record, created: true };
}

// ─────────────────────────────────────────────
// SEED LOGIC
// ─────────────────────────────────────────────

async function main() {
  console.log('🌱 Starting NOTQ seed...\n');

  let planetsCreated = 0;
  let lettersCreated = 0;
  let activitiesCreated = 0;

  for (const planetDef of PLANETS) {
    // Find-or-create planet by planet_no
    const { record: planet, created: planetCreated } = await findOrCreate(
      prisma.planet,
      { planet_no: planetDef.planet_no },
      { planet_no: planetDef.planet_no, name: planetDef.name },
    );
    if (planetCreated) planetsCreated++;

    // Update name in case it changed (idempotent update)
    if (!planetCreated && planet.name !== planetDef.name) {
      await prisma.planet.update({
        where: { id: planet.id },
        data: { name: planetDef.name },
      });
    }

    console.log(`  🪐 Planet ${planet.planet_no}: ${planetDef.name} ${planetCreated ? '(created)' : '(exists)'}`);

    for (const letterDef of planetDef.letters) {
      // Find-or-create letter by (planet_id, character)
      const { record: letter, created: letterCreated } = await findOrCreate(
        prisma.letter,
        { planet_id: planet.id, character: letterDef.character },
        {
          planet_id: planet.id,
          character: letterDef.character,
          difficulty_order: letterDef.difficulty_order,
          phoneme: null, // pending phonetic content
        },
      );
      if (letterCreated) lettersCreated++;

      console.log(`    ✏️  Letter: ${letter.character} ${letterCreated ? '(created)' : '(exists)'}`);

      for (const tmpl of ACTIVITY_TEMPLATES) {
        // Find-or-create activity by (letter_id, sequence_no)
        const { created: activityCreated } = await findOrCreate(
          prisma.activity,
          { letter_id: letter.id, sequence_no: tmpl.sequence_no },
          {
            letter_id: letter.id,
            activity_type: tmpl.activity_type,
            skill_type: tmpl.skill_type,
            sequence_no: tmpl.sequence_no,
            content_ref: null, // pending approved asset references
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
