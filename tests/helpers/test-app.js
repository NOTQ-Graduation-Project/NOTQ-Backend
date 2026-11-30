import './test-env.js';
import { mock } from 'node:test';
import jwt from 'jsonwebtoken';
import app from '../../src/app.js';
import { env } from '../../src/config/env.js';

export const startTestServer = async () => {
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const request = async (path, { method = 'GET', body, headers = {}, token } = {}) => {
    const requestHeaders = { ...headers };
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }

    let serializedBody;
    if (body !== undefined) {
      requestHeaders['Content-Type'] = 'application/json';
      serializedBody = JSON.stringify(body);
    }

    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: requestHeaders,
      body: serializedBody,
    });

    const text = await response.text();
    let json = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
    }

    return { status: response.status, headers: response.headers, body: json, text };
  };

  const close = () =>
    new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });

  return { baseUrl, request, close };
};

export const signTestToken = (parentId, options = {}) =>
  jwt.sign({ sub: parentId }, env.jwtSecret, { expiresIn: '1h', ...options });

export const createStubTracker = () => {
  const stubs = [];

  const stub = (target, key, implementation) => {
    const original = target[key];
    const fn = mock.fn(implementation);
    target[key] = fn;
    stubs.push({ target, key, original });
    return fn;
  };

  const restore = () => {
    while (stubs.length > 0) {
      const { target, key, original } = stubs.pop();
      target[key] = original;
    }
  };

  return { stub, restore };
};
