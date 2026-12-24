import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import prisma from '../src/db/prisma.js';
import { signTestToken, startTestServer } from '../tests/helpers/test-app.js';

describe('Real PostgreSQL integration & concurrency tests', () => {
  const runSuffix = crypto.randomUUID().slice(0, 8);
  let server;
  let realFetch;
  const savedNodeEnv = process.env.NODE_ENV;

  let parent1;
  let parent2;
  let child1;
  let testPath;
  let testLevel;
  let testPlanet;
  let testLetter;
  let publishedPronActivity;
  let unpublishedActivity;
  let testTargetWord;

  before(async () => {
    realFetch = globalThis.fetch;
    process.env.NODE_ENV = 'test';
    process.env.AI_SERVICE_URL = 'http://ai.local';
    process.env.PRONUNCIATION_PASS_THRESHOLD = '65';

    server = await startTestServer();

    parent1 = await prisma.parent.create({
      data: {
        username: `dbtest_p1_${runSuffix}`,
        email: `dbtest_p1_${runSuffix}@example.com`,
        password_hash: 'not-used-in-jwt-test',
      },
    });

    parent2 = await prisma.parent.create({
      data: {
        username: `dbtest_p2_${runSuffix}`,
        email: `dbtest_p2_${runSuffix}@example.com`,
        password_hash: 'not-used-in-jwt-test',
      },
    });

    child1 = await prisma.childProfile.create({
      data: {
        parent_id: parent1.id,
        display_name: `Child ${runSuffix}`,
        age: 'FOUR',
      },
    });

    testPath = await prisma.learningPath.create({
      data: {
        title: `DB Integration Path ${runSuffix}`,
        display_order: 9999,
        is_published: true,
      },
    });

    testLevel = await prisma.level.create({
      data: {
        learning_path_id: testPath.id,
        title: `DB Integration Level ${runSuffix}`,
        sequence_no: 9999,
        is_published: true,
      },
    });

    testPlanet = await prisma.planet.create({
      data: {
        planet_no: 9999,
        name: `DB Integration Planet ${runSuffix}`,
      },
    });

    testLetter = await prisma.letter.create({
      data: {
        planet_id: testPlanet.id,
        character: `T${runSuffix.slice(0, 2)}`,
        letter_order: 1,
      },
    });

    publishedPronActivity = await prisma.activity.create({
      data: {
        letter_id: testLetter.id,
        level_id: testLevel.id,
        title: 'DB Test Pronunciation',
        activity_type: 'WORD_PRONUNCIATION',
        skill_type: 'PRONUNCIATION',
        sequence_no: 1,
        is_published: true,
      },
    });

    unpublishedActivity = await prisma.activity.create({
      data: {
        letter_id: testLetter.id,
        level_id: testLevel.id,
        title: 'DB Test Unpublished',
        activity_type: 'INTERACTIVE_STORY',
        skill_type: 'COMPREHENSION',
        sequence_no: 2,
        is_published: false,
      },
    });

    testTargetWord = await prisma.targetWord.create({
      data: {
        activity_id: publishedPronActivity.id,
        word_text: 'اختبار',
        lexicon_key: `db_test_${runSuffix}`,
      },
    });
  });

  after(async () => {
    globalThis.fetch = realFetch;
    if (savedNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = savedNodeEnv;

    try {
      if (child1) {
        await prisma.childActivityCompletion.deleteMany({ where: { child_id: child1.id } });
        await prisma.childLetterProgress.deleteMany({ where: { child_id: child1.id } });
        await prisma.learningSession.deleteMany({ where: { child_id: child1.id } });
        await prisma.childProfile.deleteMany({ where: { id: child1.id } });
      }
      if (testTargetWord) {
        await prisma.targetWord.deleteMany({ where: { id: testTargetWord.id } });
      }
      if (publishedPronActivity || unpublishedActivity) {
        await prisma.activity.deleteMany({
          where: { id: { in: [publishedPronActivity?.id, unpublishedActivity?.id].filter(Boolean) } },
        });
      }
      if (testLetter) {
        await prisma.letter.deleteMany({ where: { id: testLetter.id } });
      }
      if (testLevel) {
        await prisma.level.deleteMany({ where: { id: testLevel.id } });
      }
      if (testPath) {
        await prisma.learningPath.deleteMany({ where: { id: testPath.id } });
      }
      if (testPlanet) {
        await prisma.planet.deleteMany({ where: { id: testPlanet.id } });
      }
      if (parent1 || parent2) {
        await prisma.parent.deleteMany({
          where: { id: { in: [parent1?.id, parent2?.id].filter(Boolean) } },
        });
      }
    } finally {
      await server?.close();
      await prisma.$disconnect();
    }
  });

  const makeAudioForm = () => {
    const form = new FormData();
    form.append('activityId', publishedPronActivity.id);
    form.append('wordId', testTargetWord.id);
    form.append('audio', new Blob([Buffer.from('RIFF-real-db-test')], { type: 'audio/wav' }), 'rec.wav');
    return form;
  };

  it('enforces single active session under concurrency and updates progress safely in PostgreSQL', async () => {
    const token1 = signTestToken(parent1.id);
    const token2 = signTestToken(parent2.id);

    // 1. Concurrent session start -> one 201, one 409
    const [s1, s2] = await Promise.all([
      server.request(`/api/children/${child1.id}/sessions`, { method: 'POST', token: token1 }),
      server.request(`/api/children/${child1.id}/sessions`, { method: 'POST', token: token1 }),
    ]);

    const statuses = [s1.status, s2.status].sort();
    assert.deepEqual(statuses, [201, 409]);
    const session = (s1.status === 201 ? s1 : s2).body.data;

    // 2. Unclear audio -> no attempt, no completion
    globalThis.fetch = async (url, options) => {
      if (String(url).startsWith('http://ai.local')) {
        return new Response(JSON.stringify({ status: 'unclear_audio', count_attempt: false }), {
          status: 200,
        });
      }
      return realFetch(url, options);
    };

    const unclearRes = await server.request(
      `/api/children/${child1.id}/sessions/${session.id}/pronunciation-attempts`,
      { method: 'POST', token: token1, body: makeAudioForm() },
    );
    assert.equal(unclearRes.status, 200);
    assert.equal(unclearRes.body.status, 'unclear_audio');

    // 3. Failed counted attempt -> attemptNo 1, outcome INCORRECT, no completion
    globalThis.fetch = async (url, options) => {
      if (String(url).startsWith('http://ai.local')) {
        return new Response(
          JSON.stringify({
            status: 'success',
            count_attempt: true,
            overall_score: 40,
            is_passed: true,
          }),
          { status: 200 },
        );
      }
      return realFetch(url, options);
    };

    const failRes = await server.request(
      `/api/children/${child1.id}/sessions/${session.id}/pronunciation-attempts`,
      { method: 'POST', token: token1, body: makeAudioForm() },
    );
    assert.equal(failRes.status, 201);
    assert.equal(failRes.body.outcome, 'INCORRECT');
    assert.equal(failRes.body.attemptNo, 1);
    assert.equal(failRes.body.progress.activityCompleted, false);

    // 4. Two concurrent passing attempts -> distinct attempt numbers (2, 3), 1 completion row
    globalThis.fetch = async (url, options) => {
      if (String(url).startsWith('http://ai.local')) {
        return new Response(
          JSON.stringify({
            status: 'success',
            count_attempt: true,
            overall_score: 88,
            is_passed: false,
          }),
          { status: 200 },
        );
      }
      return realFetch(url, options);
    };

    const [passA, passB] = await Promise.all([
      server.request(
        `/api/children/${child1.id}/sessions/${session.id}/pronunciation-attempts`,
        { method: 'POST', token: token1, body: makeAudioForm() },
      ),
      server.request(
        `/api/children/${child1.id}/sessions/${session.id}/pronunciation-attempts`,
        { method: 'POST', token: token1, body: makeAudioForm() },
      ),
    ]);

    assert.equal(passA.status, 201);
    assert.equal(passB.status, 201);
    assert.deepEqual([passA.body.attemptNo, passB.body.attemptNo].sort(), [2, 3]);
    assert.deepEqual(
      [passA.body.progress.newlyCompleted, passB.body.progress.newlyCompleted].sort(),
      [false, true],
    );

    const completionsCount = await prisma.childActivityCompletion.count({
      where: { child_id: child1.id, activity_id: publishedPronActivity.id },
    });
    assert.equal(completionsCount, 1);

    const letterProgress = await prisma.childLetterProgress.findUnique({
      where: { child_id_letter_id: { child_id: child1.id, letter_id: testLetter.id } },
    });
    assert.equal(letterProgress.activities_completed, 1);
    assert.ok(letterProgress.star_awarded_at !== null);

    // 5. GET /progress returns updated stats and blocks unowned parent
    const forbiddenProgress = await server.request(`/api/children/${child1.id}/progress`, {
      token: token2,
    });
    assert.equal(forbiddenProgress.status, 403);

    const progressRes = await server.request(`/api/children/${child1.id}/progress`, {
      token: token1,
    });
    assert.equal(progressRes.status, 200);
    const dbTestPlanetProgress = progressRes.body.data.planets.find(
      (p) => p.planetId === testPlanet.id,
    );
    assert.equal(dbTestPlanetProgress.totalActivities, 1);
    assert.equal(dbTestPlanetProgress.completedActivities, 1);
    assert.equal(dbTestPlanetProgress.isCompleted, true);

    // 6. Session completed while AI call is in progress -> 409 and no 4th attempt
    globalThis.fetch = async (url, options) => {
      if (String(url).startsWith('http://ai.local')) {
        await server.request(
          `/api/children/${child1.id}/sessions/${session.id}/complete`,
          { method: 'PATCH', token: token1 },
        );
        return new Response(
          JSON.stringify({ status: 'success', count_attempt: true, overall_score: 95 }),
          { status: 200 },
        );
      }
      return realFetch(url, options);
    };

    const raceClosedRes = await server.request(
      `/api/children/${child1.id}/sessions/${session.id}/pronunciation-attempts`,
      { method: 'POST', token: token1, body: makeAudioForm() },
    );
    assert.equal(raceClosedRes.status, 409);
    assert.equal(raceClosedRes.body.errorCode, 'SESSION_NOT_ACTIVE');

    const totalAttempts = await prisma.pronunciationAttempt.count({
      where: { session_id: session.id },
    });
    assert.equal(totalAttempts, 3);
  });
});
