import './helpers/test-env.js';
import { after, afterEach, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../src/db/prisma.js';
import { createStubTracker, startTestServer } from './helpers/test-app.js';

describe('Health and routing endpoints', () => {
  let server;
  const stubs = createStubTracker();

  before(async () => {
    server = await startTestServer();
  });

  afterEach(() => {
    stubs.restore();
  });

  after(async () => {
    await server.close();
  });

  it('GET /api/health returns 200', async () => {
    const res = await server.request('/api/health');

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      success: true,
      message: 'API is running',
    });
  });

  it('GET /api/health/ready returns 200 when database query succeeds', async () => {
    stubs.stub(prisma, '$queryRaw', async () => [{ '?column?': 1 }]);

    const res = await server.request('/api/health/ready');

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      success: true,
      message: 'API and database are ready',
    });
  });

  it('GET /api/health/ready returns 503 when database query fails', async () => {
    stubs.stub(prisma, '$queryRaw', async () => {
      throw new Error('Connection refused');
    });

    const res = await server.request('/api/health/ready');

    assert.equal(res.status, 503);
    assert.deepEqual(res.body, {
      success: false,
      message: 'Database is unavailable',
    });
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await server.request('/api/nonexistent');

    assert.equal(res.status, 404);
    assert.deepEqual(res.body, {
      success: false,
      message: 'Route not found: GET /api/nonexistent',
    });
  });
});
