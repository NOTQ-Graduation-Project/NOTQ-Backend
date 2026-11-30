import './helpers/test-env.js';
import { after, afterEach, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Prisma } from '@prisma/client';
import prisma from '../src/db/prisma.js';
import { createStubTracker, signTestToken, startTestServer } from './helpers/test-app.js';

const buildCompleteDbRow = (childId, overrides = {}) => ({
  id: '55555555-5555-4555-8555-555555555555',
  child_id: childId,
  speaks_arabic: true,
  expression_method: 'FULL_SENTENCES',
  initiates_conversation: 'OFTEN',
  has_speech_difficulties: true,
  difficult_sounds: ['S', 'SH'],
  other_difficult_sound: null,
  speech_clarity: 'SOMETIMES_NEEDS_REPETITION',
  understands_simple_instructions: 'ALWAYS',
  follows_sequential_instructions: 'INDEPENDENTLY',
  distinguishes_sounds: true,
  responds_to_name: 'YES',
  speech_therapy_history: 'NEVER_RECEIVED',
  has_hearing_assessment: false,
  status: 'IN_PROGRESS',
  is_completed: false,
  completed_at: null,
  created_at: new Date('2026-11-30T10:00:00.000Z'),
  updated_at: new Date('2026-11-30T10:00:00.000Z'),
  ...overrides,
});

describe('Questionnaire endpoints', () => {
  let server;
  const stubs = createStubTracker();
  const parentId = '11111111-1111-4111-8111-111111111111';
  const otherParentId = '22222222-2222-4222-8222-222222222222';
  const childId = '33333333-3333-4333-8333-333333333333';
  let token;

  before(async () => {
    server = await startTestServer();
    token = signTestToken(parentId);
  });

  afterEach(() => {
    stubs.restore();
  });

  after(async () => {
    await server.close();
  });

  it('rejects unauthenticated requests and invalid childId UUIDs', async () => {
    const unauth = await server.request(`/api/children/${childId}/questionnaire`);
    assert.equal(unauth.status, 401);

    const invalidUuid = await server.request('/api/children/bad-uuid/questionnaire', { token });
    assert.equal(invalidUuid.status, 422);
    assert.equal(invalidUuid.body.message, 'childId must be a valid UUID');
  });

  it('rejects access to another parent child with 403', async () => {
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({
      id: childId,
      parent_id: otherParentId,
    }));

    const res = await server.request(`/api/children/${childId}/questionnaire`, { token });
    assert.equal(res.status, 403);
  });

  it('POST /api/children/:childId/questionnaire saves partial draft and converts null difficultSounds to Prisma.JsonNull', async () => {
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({
      id: childId,
      parent_id: parentId,
    }));

    let capturedUpsert = null;
    stubs.stub(prisma.childQuestionnaire, 'upsert', async (args) => {
      capturedUpsert = args;
      return buildCompleteDbRow(childId, {
        difficult_sounds: null,
        has_speech_difficulties: null,
        status: 'IN_PROGRESS',
        is_completed: false,
      });
    });

    const res = await server.request(`/api/children/${childId}/questionnaire`, {
      method: 'POST',
      token,
      body: {
        speaksArabic: true,
        difficultSounds: null,
      },
    });

    assert.equal(res.status, 200);
    assert.equal(capturedUpsert.create.difficult_sounds, Prisma.JsonNull);
    assert.equal(capturedUpsert.update.status, 'IN_PROGRESS');
    assert.equal(capturedUpsert.update.is_completed, false);
    assert.equal(capturedUpsert.update.completed_at, null);
    assert.equal(res.body.data.questionnaire.childId, childId);
    assert.equal(res.body.data.questionnaire.speaksArabic, true);
  });

  it('POST /api/children/:childId/questionnaire rejects empty body with 422', async () => {
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({
      id: childId,
      parent_id: parentId,
    }));

    const res = await server.request(`/api/children/${childId}/questionnaire`, {
      method: 'POST',
      token,
      body: {},
    });

    assert.equal(res.status, 422);
    assert.equal(res.body.message, 'At least one questionnaire answer is required');
  });

  it('GET /api/children/:childId/questionnaire returns 404 when no record exists', async () => {
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({
      id: childId,
      parent_id: parentId,
    }));
    stubs.stub(prisma.childQuestionnaire, 'findUnique', async () => null);

    const res = await server.request(`/api/children/${childId}/questionnaire`, { token });
    assert.equal(res.status, 404);
    assert.equal(res.body.message, 'Questionnaire not found');
  });

  it('POST /api/children/:childId/questionnaire/complete rejects incomplete answers', async () => {
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({
      id: childId,
      parent_id: parentId,
    }));
    stubs.stub(prisma.childQuestionnaire, 'findUnique', async () =>
      buildCompleteDbRow(childId, { responds_to_name: null, difficult_sounds: [] }),
    );

    const missingRes = await server.request(`/api/children/${childId}/questionnaire/complete`, {
      method: 'POST',
      token,
    });
    assert.equal(missingRes.status, 422);
    assert.match(missingRes.body.message, /missing required answers/);
  });

  it('POST /api/children/:childId/questionnaire/complete rejects non-empty difficultSounds when hasSpeechDifficulties is false', async () => {
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({
      id: childId,
      parent_id: parentId,
    }));
    stubs.stub(prisma.childQuestionnaire, 'findUnique', async () =>
      buildCompleteDbRow(childId, {
        has_speech_difficulties: false,
        difficult_sounds: ['S'],
      }),
    );

    const conflictRes = await server.request(`/api/children/${childId}/questionnaire/complete`, {
      method: 'POST',
      token,
    });
    assert.equal(conflictRes.status, 422);
    assert.equal(
      conflictRes.body.message,
      'difficultSounds must be empty when hasSpeechDifficulties is false',
    );
  });

  it('POST /api/children/:childId/questionnaire/complete marks questionnaire completed', async () => {
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({
      id: childId,
      parent_id: parentId,
    }));
    stubs.stub(prisma.childQuestionnaire, 'findUnique', async () =>
      buildCompleteDbRow(childId, {
        difficult_sounds: ['S', 'OTHER'],
        other_difficult_sound: 'R',
      }),
    );
    stubs.stub(prisma.childQuestionnaire, 'update', async ({ data }) =>
      buildCompleteDbRow(childId, {
        difficult_sounds: ['S', 'OTHER'],
        other_difficult_sound: 'R',
        status: data.status,
        is_completed: data.is_completed,
        completed_at: data.completed_at,
      }),
    );

    const res = await server.request(`/api/children/${childId}/questionnaire/complete`, {
      method: 'POST',
      token,
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.questionnaire.status, 'COMPLETED');
    assert.equal(res.body.data.questionnaire.isCompleted, true);
    assert.ok(res.body.data.questionnaire.completedAt);
  });

  it('POST /api/children/:childId/questionnaire/skip sets status to SKIPPED', async () => {
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({
      id: childId,
      parent_id: parentId,
    }));
    stubs.stub(prisma.childQuestionnaire, 'upsert', async () =>
      buildCompleteDbRow(childId, {
        status: 'SKIPPED',
        is_completed: false,
        completed_at: null,
      }),
    );

    const res = await server.request(`/api/children/${childId}/questionnaire/skip`, {
      method: 'POST',
      token,
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.questionnaire.status, 'SKIPPED');
    assert.equal(res.body.data.questionnaire.isCompleted, false);
  });
});
