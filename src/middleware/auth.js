import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      const err = new Error('Authentication token required');
      err.statusCode = 401;
      throw err;
    }

    const token = authHeader.slice(7);

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      const err = new Error('Invalid or expired token');
      err.statusCode = 401;
      throw err;
    }

    if (typeof payload?.sub !== 'string' || payload.sub.trim().length === 0) {
      const err = new Error('Invalid or expired token');
      err.statusCode = 401;
      throw err;
    }

    req.user = { sub: payload.sub };
    next();
  } catch (err) {
    next(err);
  }
};
