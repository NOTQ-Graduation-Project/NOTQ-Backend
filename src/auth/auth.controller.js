import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../db/prisma.js';
import { env } from '../config/env.js';
import { registerSchema, loginSchema } from './auth.schema.js';

// Dummy hash used to prevent timing-based user enumeration on login.
// bcrypt.compare will always run even if the user does not exist.
const DUMMY_HASH = '$2b$12$invalidhashfortimingnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn';

// ── Helpers ───────────────────────────────────────────────────────────

/**
 * Generate a signed JWT for the given parent id.
 */
const signToken = (parentId) =>
  jwt.sign({ sub: parentId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

/**
 * Parse a Zod SafeParseReturn and throw a 422 if validation failed.
 */
const validateOrThrow = (result) => {
  if (!result.success) {
    const message = result.error.issues.map((i) => i.message).join(', ');
    const err = new Error(message);
    err.statusCode = 422;
    throw err;
  }
  return result.data;
};

// ── Controllers ───────────────────────────────────────────────────────

/**
 * POST /api/auth/register
 * Body: { username, email, password, confirmPassword }
 */
export const register = async (req, res, next) => {
  try {
    const { username, email, password } = validateOrThrow(
      registerSchema.safeParse(req.body),
    );

    // Check if email or username already in use
    const existing = await prisma.parent.findFirst({
      where: { OR: [{ email }, { username }] },
    });
    if (existing) {
      const field = existing.email === email ? 'Email' : 'Username';
      const err = new Error(`${field} is already taken`);
      err.statusCode = 409;
      throw err;
    }

    const password_hash = await bcrypt.hash(password, 12);

    const parent = await prisma.parent.create({
      data: { username, email, password_hash },
      select: { id: true, username: true, email: true, created_at: true },
    });

    const token = signToken(parent.id);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: { user: parent, token },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = validateOrThrow(loginSchema.safeParse(req.body));

    const parent = await prisma.parent.findUnique({
      where: { email },
      select: { id: true, username: true, email: true, password_hash: true, created_at: true },
    });

    // Always run bcrypt.compare to prevent timing-based user enumeration.
    // If the user does not exist, compare against the dummy hash (always false).
    const passwordMatches = await bcrypt.compare(
      password,
      parent ? parent.password_hash : DUMMY_HASH,
    );

    if (!parent || !passwordMatches) {
      const err = new Error('Invalid email or password');
      err.statusCode = 401;
      throw err;
    }

    const token = signToken(parent.id);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: {
        user: { id: parent.id, username: parent.username, email: parent.email, created_at: parent.created_at },
        token,
      },
    });
  } catch (err) {
    next(err);
  }
};
