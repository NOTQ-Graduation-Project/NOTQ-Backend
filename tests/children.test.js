import './helpers/test-env.js';
import { after, afterEach, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../src/db/prisma.js';
import { createStubTracker, signTestToken, startTestServer } from './helpers/test-app.js';

describe('Children endpoints', () => {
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

  it('rejects unauthenticated requests with 401', async () => {
    const res = await server.request('/api/children');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('POST /api/children creates a child profile with speaks_arabic in a transaction', async () => {
    let createdChildInput = null;
    let createdQuestionnaireInput = null;

    stubs.stub(prisma, '$transaction', async (callback) => callback(prisma));
    stubs.stub(prisma.childProfile, 'create', async ({ data }) => {
      createdChildInput = data;
      return { id: childId, ...data };
    });
    stubs.stub(prisma.childQuestionnaire, 'create', async ({ data }) => {
      createdQuestionnaireInput = data;
      return { id: '44444444-4444-4444-8444-444444444444', ...data };
    });
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({
      id: childId,
      parent_id: parentId,
      display_name: 'Zayd',
      age: 'FOUR',
      screen_time_enabled: true,
      daily_limit_minutes: 45,
      questionnaire: { speaks_arabic: true },
    }));

    const res = await server.request('/api/children', {
      method: 'POST',
      token,
      body: {
        display_name: 'Zayd',
        age: 4,
        daily_limit_minutes: 45,
        speaks_arabic: true,
      },
    });

    assert.equal(res.status, 201);
    assert.equal(createdChildInput.age, 'FOUR');
    assert.equal(createdChildInput.parent_id, parentId);
    assert.deepEqual(createdQuestionnaireInput, { child_id: childId, speaks_arabic: true });
    assert.deepEqual(res.body, {
      success: true,
      data: {
        child: {
          id: childId,
          display_name: 'Zayd',
          age: 4,
          speaks_arabic: true,
          avatar: 'DEFAULT_CHILD_AVATAR',
          screen_time_enabled: true,
          daily_limit_minutes: 45,
          questionnaire_completed: false
        },
      },
    });
  });

  it('POST /api/children returns 422 for invalid child payload', async () => {
    const res = await server.request('/api/children', {
      method: 'POST',
      token,
      body: {
        display_name: '',
        age: 6,
      },
    });

    assert.equal(res.status, 422);
    assert.equal(res.body.success, false);
  });

  it('GET /api/children lists children belonging to authenticated parent', async () => {
    stubs.stub(prisma.childProfile, 'findMany', async ({ where }) => {
      assert.equal(where.parent_id, parentId);
      return [
        {
          id: childId,
          parent_id: parentId,
          display_name: 'Amina',
          age: 'THREE',
          screen_time_enabled: false,
          daily_limit_minutes: null,
          questionnaire: null,
        },
      ];
    });

    const res = await server.request('/api/children', { token });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      success: true,
      data: {
        children: [
          {
            id: childId,
            display_name: 'Amina',
            age: 3,
            speaks_arabic: null,
            avatar: 'DEFAULT_CHILD_AVATAR',
            screen_time_enabled: false,
            daily_limit_minutes: null,
            questionnaire_completed: false
          },
        ],
      },
    });
  });

  it('GET /api/children/:id handles invalid UUID (422) and missing child (404)', async () => {
    const badIdRes = await server.request('/api/children/not-a-uuid', { token });
    assert.equal(badIdRes.status, 422);

    stubs.stub(prisma.childProfile, 'findUnique', async () => null);
    const missingRes = await server.request(`/api/children/${childId}`, { token });
    assert.equal(missingRes.status, 404);
  });

  it('GET /api/children/:id returns 403 for unowned child', async () => {
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({
      id: childId,
      parent_id: otherParentId,
      display_name: 'Other',
      age: 'FIVE',
      screen_time_enabled: true,
      daily_limit_minutes: null,
      questionnaire: null,
    }));

    const forbiddenRes = await server.request(`/api/children/${childId}`, { token });
    assert.equal(forbiddenRes.status, 403);
  });

  it('PATCH /api/children/:id updates child and upserts speaks_arabic', async () => {
    let findCalls = 0;
    let updatedData = null;

    stubs.stub(prisma, '$transaction', async (callback) => callback(prisma));
    stubs.stub(prisma.childProfile, 'findUnique', async () => {
      findCalls += 1;
      if (findCalls === 1) {
        return {
          id: childId,
          parent_id: parentId,
          display_name: 'Zayd',
          age: 'FOUR',
          screen_time_enabled: true,
          daily_limit_minutes: 30,
          questionnaire: { speaks_arabic: false },
        };
      }
      return {
        id: childId,
        parent_id: parentId,
        display_name: 'Zayd Updated',
        age: 'FIVE',
        screen_time_enabled: true,
        daily_limit_minutes: 60,
        questionnaire: { speaks_arabic: true },
      };
    });
    stubs.stub(prisma.childProfile, 'update', async ({ data }) => {
      updatedData = data;
      return {};
    });
    stubs.stub(prisma.childQuestionnaire, 'upsert', async () => ({}));

    const res = await server.request(`/api/children/${childId}`, {
      method: 'PATCH',
      token,
      body: {
        display_name: 'Zayd Updated',
        age: 5,
        daily_limit_minutes: 60,
        speaks_arabic: true,
      },
    });

    assert.equal(res.status, 200);
    assert.equal(updatedData.age, 'FIVE');
    assert.equal(res.body.data.child.display_name, 'Zayd Updated');
    assert.equal(res.body.data.child.age, 5);
    assert.equal(res.body.data.child.speaks_arabic, true);
  });

  it('PATCH /api/children/:id returns 422 when body has no updatable fields', async () => {
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({
      id: childId,
      parent_id: parentId,
      display_name: 'Zayd',
      age: 'FOUR',
      screen_time_enabled: true,
      daily_limit_minutes: 30,
      questionnaire: null,
    }));

    const res = await server.request(`/api/children/${childId}`, {
      method: 'PATCH',
      token,
      body: {},
    });

    assert.equal(res.status, 422);
    assert.equal(res.body.message, 'At least one field is required');
  });

  it('DELETE /api/children/:id deletes owned child', async () => {
    let deletedId = null;
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({
      id: childId,
      parent_id: parentId,
      display_name: 'Zayd',
      age: 'FOUR',
      screen_time_enabled: true,
      daily_limit_minutes: 30,
      questionnaire: null,
    }));
    stubs.stub(prisma.childProfile, 'delete', async ({ where }) => {
      deletedId = where.id;
      return { id: where.id };
    });

    const res = await server.request(`/api/children/${childId}`, {
      method: 'DELETE',
      token,
    });

    assert.equal(res.status, 200);
    assert.equal(deletedId, childId);
    assert.deepEqual(res.body, {
      success: true,
      message: 'Child profile deleted successfully',
    });
  });
});
