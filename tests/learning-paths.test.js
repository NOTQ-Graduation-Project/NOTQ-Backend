import './helpers/test-env.js';
import { after, afterEach, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../src/db/prisma.js';
import { createStubTracker, signTestToken, startTestServer } from './helpers/test-app.js';

describe('Learning paths endpoints', () => {
  let server;
  const stubs = createStubTracker();
  const parentId = '11111111-1111-4111-8111-111111111111';
  const otherParentId = '22222222-2222-4222-8222-222222222222';
  const childId = '33333333-3333-4333-8333-333333333333';
  const pathId = '44444444-4444-4444-8444-444444444444';
  const levelId = '66666666-6666-4666-8666-666666666666';
  const otherLevelId = '77777777-7777-4777-8777-777777777777';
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

  const stubOwnedChild = (ownerId = parentId) => stubs.stub(
    prisma.childProfile,
    'findUnique',
    async ({ where }) => {
      assert.equal(where.id, childId);
      return { id: childId, parent_id: ownerId };
    },
  );

  it('rejects unauthenticated requests', async () => {
    const res = await server.request(`/api/children/${childId}/learning-paths`);

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('returns published learning paths for an owned child in display order', async () => {
    stubOwnedChild();
    stubs.stub(prisma.learningPath, 'findMany', async ({ where, orderBy, select }) => {
      assert.deepEqual(where, { is_published: true });
      assert.deepEqual(orderBy, [{ display_order: 'asc' }, { id: 'asc' }]);
      assert.equal(select.is_published, undefined);
      return [{
        id: pathId,
        title: 'Sound discovery',
        description: null,
        display_order: 2,
        created_at: new Date('2026-01-01T00:00:00.000Z'),
        updated_at: new Date('2026-01-02T00:00:00.000Z'),
      }];
    });

    const res = await server.request(`/api/children/${childId}/learning-paths`, { token });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.learningPaths[0].id, pathId);
    assert.equal(res.body.data.learningPaths[0].title, 'Sound discovery');
    assert.equal(res.body.data.learningPaths[0].is_published, undefined);
  });

  it('does not access learning content for another parent\'s child', async () => {
    stubOwnedChild(otherParentId);
    const findPaths = stubs.stub(prisma.learningPath, 'findMany', async () => {
      assert.fail('learning paths must not be queried for an unowned child');
    });

    const res = await server.request(`/api/children/${childId}/learning-paths`, { token });

    assert.equal(res.status, 403);
    assert.equal(findPaths.mock.callCount(), 0);
  });

  it('returns 404 for a missing or unpublished learning path', async () => {
    stubOwnedChild();
    stubs.stub(prisma.learningPath, 'findFirst', async ({ where }) => {
      assert.deepEqual(where, { id: pathId, is_published: true });
      return null;
    });

    const res = await server.request(`/api/children/${childId}/learning-paths/${pathId}`, { token });

    assert.equal(res.status, 404);
    assert.equal(res.body.message, 'Learning path not found');
  });

  it('returns only published levels for the requested published learning path in order', async () => {
    stubOwnedChild();
    stubs.stub(prisma.learningPath, 'findFirst', async ({ where }) => {
      assert.deepEqual(where, { id: pathId, is_published: true });
      return { id: pathId };
    });
    stubs.stub(prisma.level, 'findMany', async ({ where, orderBy }) => {
      assert.deepEqual(where, { learning_path_id: pathId, is_published: true });
      assert.deepEqual(orderBy, [{ sequence_no: 'asc' }, { id: 'asc' }]);
      return [{ id: levelId, title: 'First sounds', sequence_no: 1 }];
    });

    const res = await server.request(`/api/children/${childId}/learning-paths/${pathId}/levels`, { token });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.levels.map(({ id }) => id), [levelId]);
  });

  it('scopes levels to the requested path instead of returning another path\'s levels', async () => {
    stubOwnedChild();
    stubs.stub(prisma.learningPath, 'findFirst', async () => ({ id: pathId }));
    stubs.stub(prisma.level, 'findMany', async ({ where }) => {
      assert.equal(where.learning_path_id, pathId);
      return [];
    });

    const res = await server.request(`/api/children/${childId}/learning-paths/${pathId}/levels`, { token });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.levels, []);
  });

  it('returns published activities for the requested published level in order', async () => {
    stubOwnedChild();
    stubs.stub(prisma.level, 'findFirst', async ({ where }) => {
      assert.deepEqual(where, {
        id: levelId,
        is_published: true,
        learning_path: { is: { is_published: true } },
      });
      return { id: levelId };
    });
    stubs.stub(prisma.activity, 'findMany', async ({ where, orderBy }) => {
      assert.deepEqual(where, { level_id: levelId, is_published: true });
      assert.deepEqual(orderBy, [{ sequence_no: 'asc' }, { id: 'asc' }]);
      return [{
        id: otherLevelId,
        title: 'Listen and choose',
        activity_type: 'LETTER_RECOGNITION',
        skill_type: 'RECOGNITION',
        sequence_no: 1,
        content_ref: null,
      }];
    });

    const res = await server.request(`/api/children/${childId}/levels/${levelId}/activities`, { token });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.activities.map(({ sequence_no }) => sequence_no), [1]);
  });

  it('does not return activities for a level from an unpublished path', async () => {
    stubOwnedChild();
    stubs.stub(prisma.level, 'findFirst', async () => null);
    const findActivities = stubs.stub(prisma.activity, 'findMany', async () => {
      assert.fail('activities must not be queried for an unavailable level');
    });

    const res = await server.request(`/api/children/${childId}/levels/${levelId}/activities`, { token });

    assert.equal(res.status, 404);
    assert.equal(res.body.message, 'Level not found');
    assert.equal(findActivities.mock.callCount(), 0);
  });

  it('rejects malformed identifiers before querying the database', async () => {
    const res = await server.request('/api/children/not-a-uuid/learning-paths', { token });

    assert.equal(res.status, 422);
    assert.equal(res.body.message, 'childId must be a valid UUID');
  });
});