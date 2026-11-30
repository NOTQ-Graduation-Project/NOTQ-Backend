import './helpers/test-env.js';
import { after, afterEach, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../src/db/prisma.js';
import { env } from '../src/config/env.js';
import { createStubTracker, startTestServer } from './helpers/test-app.js';

describe('Auth endpoints', () => {
  let server;
  const stubs = createStubTracker();
  const parentId = '11111111-1111-4111-8111-111111111111';

  before(async () => {
    server = await startTestServer();
  });

  afterEach(() => {
    stubs.restore();
  });

  after(async () => {
    await server.close();
  });

  it('POST /api/auth/register creates a parent account and returns a valid JWT', async () => {
    stubs.stub(prisma.parent, 'findFirst', async () => null);
    let capturedCreateData = null;
    stubs.stub(prisma.parent, 'create', async ({ data }) => {
      capturedCreateData = data;
      return {
        id: parentId,
        username: data.username,
        email: data.email,
        created_at: new Date('2026-11-30T10:00:00.000Z'),
      };
    });

    const res = await server.request('/api/auth/register', {
      method: 'POST',
      body: {
        username: '  Amira  ',
        email: 'Amira@Example.COM',
        password: 'strongPassword123',
        confirmPassword: 'strongPassword123',
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.message, 'Account created successfully');
    assert.equal(res.body.data.user.username, 'Amira');
    assert.equal(res.body.data.user.email, 'amira@example.com');
    assert.equal(res.body.data.user.password_hash, undefined);

    assert.notEqual(capturedCreateData.password_hash, 'strongPassword123');
    assert.equal(await bcrypt.compare('strongPassword123', capturedCreateData.password_hash), true);

    const decoded = jwt.verify(res.body.data.token, env.jwtSecret);
    assert.equal(decoded.sub, parentId);
  });

  it('POST /api/auth/register returns 409 when email already exists', async () => {
    stubs.stub(prisma.parent, 'findFirst', async () => ({
      id: parentId,
      email: 'amira@example.com',
      username: 'OtherUser',
    }));

    const res = await server.request('/api/auth/register', {
      method: 'POST',
      body: {
        username: 'Amira',
        email: 'amira@example.com',
        password: 'strongPassword123',
        confirmPassword: 'strongPassword123',
      },
    });

    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Email is already taken');
  });

  it('POST /api/auth/register returns 409 when username already exists', async () => {
    stubs.stub(prisma.parent, 'findFirst', async () => ({
      id: parentId,
      email: 'other@example.com',
      username: 'Amira',
    }));

    const res = await server.request('/api/auth/register', {
      method: 'POST',
      body: {
        username: 'Amira',
        email: 'amira@example.com',
        password: 'strongPassword123',
        confirmPassword: 'strongPassword123',
      },
    });

    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Username is already taken');
  });

  it('POST /api/auth/register returns 422 on validation errors', async () => {
    const res = await server.request('/api/auth/register', {
      method: 'POST',
      body: {
        username: 'a',
        email: 'bad-email',
        password: '123',
        confirmPassword: '456',
      },
    });

    assert.equal(res.status, 422);
    assert.equal(res.body.success, false);
  });

  it('POST /api/auth/login succeeds with valid credentials', async () => {
    const passwordHash = await bcrypt.hash('strongPassword123', 4);
    stubs.stub(prisma.parent, 'findUnique', async () => ({
      id: parentId,
      username: 'Amira',
      email: 'amira@example.com',
      password_hash: passwordHash,
      created_at: new Date('2026-11-30T10:00:00.000Z'),
    }));

    const res = await server.request('/api/auth/login', {
      method: 'POST',
      body: {
        email: 'AMIRA@example.com',
        password: 'strongPassword123',
      },
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.message, 'Logged in successfully');
    assert.equal(res.body.data.user.id, parentId);
    assert.equal(res.body.data.user.password_hash, undefined);

    const decoded = jwt.verify(res.body.data.token, env.jwtSecret);
    assert.equal(decoded.sub, parentId);
  });

  it('POST /api/auth/login returns 401 for unknown email', async () => {
    stubs.stub(prisma.parent, 'findUnique', async () => null);

    const res = await server.request('/api/auth/login', {
      method: 'POST',
      body: {
        email: 'missing@example.com',
        password: 'somePassword',
      },
    });

    assert.equal(res.status, 401);
    assert.equal(res.body.message, 'Invalid email or password');
  });

  it('POST /api/auth/login returns 401 for wrong password', async () => {
    const passwordHash = await bcrypt.hash('correctPassword', 4);
    stubs.stub(prisma.parent, 'findUnique', async () => ({
      id: parentId,
      username: 'Amira',
      email: 'amira@example.com',
      password_hash: passwordHash,
      created_at: new Date(),
    }));

    const res = await server.request('/api/auth/login', {
      method: 'POST',
      body: {
        email: 'amira@example.com',
        password: 'wrongPassword',
      },
    });

    assert.equal(res.status, 401);
    assert.equal(res.body.message, 'Invalid email or password');
  });
});
