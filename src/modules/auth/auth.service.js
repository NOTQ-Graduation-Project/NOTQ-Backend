import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { env } from "../../config/env.js";
import * as usersRepository from "./users.memory.repository.js";

function createError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function toPublicUser(user) {
    return {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        createdAt: user.createdAt,
    };
}

function createAccessToken(user) {
    return jwt.sign({}, env.JWT_SECRET, {
        subject: user.id,
        expiresIn: env.JWT_EXPIRES_IN,
    });
}

export async function register({ fullName, email, password }) {
    const existingUser = await usersRepository.findByEmail(email);

    if (existingUser) {
        throw createError("Email is already registered", 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await usersRepository.createUser({
        fullName,
        email,
        passwordHash,
    });

    return {
        user: toPublicUser(user),
        accessToken: createAccessToken(user),
    };
}

export async function login({ email, password }) {
    const user = await usersRepository.findByEmail(email);

    if (!user) {
        throw createError("Invalid email or password", 401);
    }

    const passwordMatches = await bcrypt.compare(
        password,
        user.passwordHash,
    );

    if (!passwordMatches) {
        throw createError("Invalid email or password", 401);
    }

    return {
        user: toPublicUser(user),
        accessToken: createAccessToken(user),
    };
}

export async function getCurrentUser(userId) {
    const user = await usersRepository.findById(userId);

    if (!user) {
        throw createError("User not found", 401);
    }

    return toPublicUser(user);
}