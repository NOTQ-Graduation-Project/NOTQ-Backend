import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../db/prisma.js';
import { env } from '../config/env.js';
import { registerSchema, loginSchema } from './auth.schema.js';

const DUMMY_HASH = '$2b$12$invalidhashfortimingnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn';

const signToken = (parentId) =>
  jwt.sign({ sub: parentId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

const validateOrThrow = (result) => {
  if (!result.success) {
    const error = new Error(result.error.issues.map((issue) => issue.message).join(', '));
    error.statusCode = 422;
    throw error;
  }

  return result.data;
};

export const register = async (req, res, next) => {
  try {
    const { username, email, password } = validateOrThrow(registerSchema.safeParse(req.body));

    const existing = await prisma.parent.findFirst({
      where: { OR: [{ email }, { username }] },
    });

    if (existing) {
      const error = new Error(existing.email === email ? 'Email is already taken' : 'Username is already taken');
      error.statusCode = 409;
      throw error;
    }

    const password_hash = await bcrypt.hash(password, 12);
    let parent;
    try {
      parent = await prisma.parent.create({
        data: { username, email, password_hash },
        select: { id: true, username: true, email: true, created_at: true },
      });
    } catch (createError) {
      if (createError?.code === 'P2002') {
        const target = Array.isArray(createError.meta?.target)
          ? createError.meta.target.join(',')
          : String(createError.meta?.target ?? '');
        const message = target.includes('username')
          ? 'Username is already taken'
          : target.includes('email')
            ? 'Email is already taken'
            : 'Email or username is already taken';
        const conflict = new Error(message);
        conflict.statusCode = 409;
        throw conflict;
      }
      throw createError;
    }

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: { user: parent, token: signToken(parent.id) },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = validateOrThrow(loginSchema.safeParse(req.body));
    const parent = await prisma.parent.findUnique({
      where: { email },
      select: { id: true, username: true, email: true, password_hash: true, created_at: true },
    });

    const passwordMatches = await bcrypt.compare(
      password,
      parent ? parent.password_hash : DUMMY_HASH,
    );

    if (!parent || !passwordMatches) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: {
        user: {
          id: parent.id,
          username: parent.username,
          email: parent.email,
          created_at: parent.created_at,
        },
        token: signToken(parent.id),
      },
    });
  } catch (error) {
    next(error);
  }
};
