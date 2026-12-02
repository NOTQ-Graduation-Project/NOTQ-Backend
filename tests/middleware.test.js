import './helpers/test-env.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';
import { authenticate } from '../src/middleware/auth.js';
import { errorHandler } from '../src/middleware/error-handler.js';
import { notFound } from '../src/middleware/not-found.js';

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

describe('authenticate middleware', () => {
  it('calls next with 401 when Authorization header is missing', () => {
    const req = { headers: {} };
    let capturedErr;
    authenticate(req, createMockRes(), (err) => {
      capturedErr = err;
    });

    assert.equal(capturedErr.statusCode, 401);
    assert.equal(capturedErr.message, 'Authentication token required');
  });

  it('calls next with 401 when Authorization scheme is not Bearer', () => {
    const req = { headers: { authorization: 'Basic abc123' } };
    let capturedErr;
    authenticate(req, createMockRes(), (err) => {
      capturedErr = err;
    });

    assert.equal(capturedErr.statusCode, 401);
    assert.equal(capturedErr.message, 'Authentication token required');
  });

  it('calls next with 401 for an invalid or expired token', () => {
    const expiredToken = jwt.sign({ sub: 'parent-1' }, env.jwtSecret, { expiresIn: -10 });
    const req = { headers: { authorization: `Bearer ${expiredToken}` } };
    let capturedErr;
    authenticate(req, createMockRes(), (err) => {
      capturedErr = err;
    });

    assert.equal(capturedErr.statusCode, 401);
    assert.equal(capturedErr.message, 'Invalid or expired token');
  });

  it('attaches req.user.sub and calls next() for a valid token', () => {
    const token = jwt.sign({ sub: 'parent-123' }, env.jwtSecret, { expiresIn: '1h' });
    const req = { headers: { authorization: `Bearer ${token}` } };
    let capturedErr = 'not-called';
    authenticate(req, createMockRes(), (err) => {
      capturedErr = err;
    });

    assert.equal(capturedErr, undefined);
    assert.deepEqual(req.user, { sub: 'parent-123' });
  });
});

describe('notFound middleware', () => {
  it('returns 404 JSON with method and originalUrl', () => {
    const req = { method: 'GET', originalUrl: '/api/does-not-exist' };
    const res = createMockRes();

    notFound(req, res, () => {});

    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, {
      success: false,
      message: 'Route not found: GET /api/does-not-exist',
    });
  });
});

describe('errorHandler middleware', () => {
  it('preserves statusCode and message for 4xx client errors', () => {
    const err = Object.assign(new Error('Validation failed'), { statusCode: 422 });
    const res = createMockRes();

    errorHandler(err, {}, res, () => {});

    assert.equal(res.statusCode, 422);
    assert.deepEqual(res.body, {
      success: false,
      message: 'Validation failed',
    });
  });

  it('hides internal error message and stack for 5xx errors outside development', () => {
    const originalConsoleError = console.error;
    console.error = () => {};
    try {
      const err = new Error('Database connection string leaked');
      const res = createMockRes();

      errorHandler(err, {}, res, () => {});

      assert.equal(res.statusCode, 500);
      assert.deepEqual(res.body, {
        success: false,
        message: 'Internal Server Error',
      });
    } finally {
      console.error = originalConsoleError;
    }
  });
});
