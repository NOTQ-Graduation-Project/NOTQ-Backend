import './helpers/test-env.js';
import { after, afterEach, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../src/db/prisma.js';
import { createStubTracker, signTestToken, startTestServer } from './helpers/test-app.js';

describe('Child planets endpoint', () => {
  let server;
  const stubs = createStubTracker();
  const parentId = '11111111-1111-4111-8111-111111111111';
  const otherParentId = '22222222-2222-4222-8222-222222222222';
  const childId = '33333333-3333-4333-8333-333333333333';
  const planetId = (order) => `aaaaaaaa-aaaa-4aaa-8aaa-${String(order).padStart(12, '0')}`;
  let token;

  const buildPlanets = (completedPlanetCount = 0, partialStars = 0) =>
    Array.from({ length: 7 }, (_, index) => {
      const planet_no = index + 1;
      const completedLetters = planet_no <= completedPlanetCount ? 4 : planet_no === completedPlanetCount + 1 ? partialStars : 0;
      return {
        id: planetId(planet_no),
        planet_no,
        letters: Array.from({ length: 4 }, (_, letterIndex) => ({
          progress: letterIndex < completedLetters ? [{ star_awarded_at: new Date() }] : [],
        })),
      };
    });

  const stubChild = (ownerId = parentId) => {
    stubs.stub(prisma.childProfile, 'findUnique', async () => ({ id: childId, parent_id: ownerId }));
  };

  const stubPlanets = (planets) => {
    stubs.stub(prisma.planet, 'findMany', async () => planets);
  };

  before(async () => {
    server = await startTestServer();
    token = signTestToken(parentId);
  });

  afterEach(() => stubs.restore());
  after(async () => server.close());

  it('requires authentication and validates childId', async () => {
    const unauthenticated = await server.request(`/api/children/${childId}/planets`);
    assert.equal(unauthenticated.status, 401);

    const invalidId = await server.request('/api/children/not-a-uuid/planets', { token });
    assert.equal(invalidId.status, 422);
    assert.equal(invalidId.body.message, 'childId must be a valid UUID');
  });

  it('returns 404 for a missing child and 403 for another parent child', async () => {
    stubs.stub(prisma.childProfile, 'findUnique', async () => null);
    const missing = await server.request(`/api/children/${childId}/planets`, { token });
    assert.equal(missing.status, 404);
    stubs.restore();

    stubChild(otherParentId);
    const forbidden = await server.request(`/api/children/${childId}/planets`, { token });
    assert.equal(forbidden.status, 403);
  });

  it('unlocks only planet 1 for a new child and returns all planets', async () => {
    stubChild();
    stubPlanets(buildPlanets());

    const response = await server.request(`/api/children/${childId}/planets`, { token });
    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.data.totalPlanets, 7);
    assert.equal(response.body.data.unlockedPlanets, 1);
    assert.equal(response.body.data.planets.length, 7);
    assert.deepEqual(response.body.data.planets.map(({ order, status }) => [order, status]), [
      [1, 'Unlocked'], [2, 'Locked'], [3, 'Locked'], [4, 'Locked'],
      [5, 'Locked'], [6, 'Locked'], [7, 'Locked'],
    ]);
  });

  it('keeps the next planet locked until all four preceding letters earn stars', async () => {
    stubChild();
    stubPlanets(buildPlanets(0, 3));

    const response = await server.request(`/api/children/${childId}/planets`, { token });
    assert.equal(response.body.data.unlockedPlanets, 1);
    assert.equal(response.body.data.planets[1].status, 'Locked');
  });

  it('unlocks the next planet after all four letters on the preceding planet earn stars', async () => {
    stubChild();
    stubPlanets(buildPlanets(1));

    const response = await server.request(`/api/children/${childId}/planets`, { token });
    assert.equal(response.body.data.unlockedPlanets, 2);
    assert.equal(response.body.data.planets[1].status, 'Unlocked');
    assert.equal(response.body.data.planets[2].status, 'Locked');
  });

  it('unlocks planets sequentially as completed planets accumulate', async () => {
    stubChild();
    stubPlanets(buildPlanets(4));

    const response = await server.request(`/api/children/${childId}/planets`, { token });
    assert.equal(response.body.data.unlockedPlanets, 5);
    assert.deepEqual(response.body.data.planets.slice(0, 6).map(({ status }) => status), [
      'Unlocked', 'Unlocked', 'Unlocked', 'Unlocked', 'Unlocked', 'Locked',
    ]);
  });

  it('reports all seven planets unlocked when all seven are completed', async () => {
    stubChild();
    stubPlanets(buildPlanets(7));

    const response = await server.request(`/api/children/${childId}/planets`, { token });
    assert.equal(response.body.data.totalPlanets, 7);
    assert.equal(response.body.data.unlockedPlanets, 7);
    assert.ok(response.body.data.planets.every(({ status }) => status === 'Unlocked'));
    assert.deepEqual(Object.keys(response.body.data.planets[0]).sort(), ['id', 'order', 'status']);
  });
});
