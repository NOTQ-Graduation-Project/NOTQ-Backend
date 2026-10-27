import { randomUUID } from "node:crypto";

const usersById = new Map();
const userIdByEmail = new Map();

export async function findByEmail(email) {
    const userId = userIdByEmail.get(email);

    if (!userId) {
        return null;
    }

    return usersById.get(userId) ?? null;
}

export async function findById(id) {
    return usersById.get(id) ?? null;
}

export async function createUser({ fullName, email, passwordHash }) {
    if (userIdByEmail.has(email)) {
        const error = new Error("Email is already registered");
        error.statusCode = 409;
        throw error;
    }

    const user = {
        id: randomUUID(),
        fullName,
        email,
        passwordHash,
        createdAt: new Date().toISOString(),
    };

    usersById.set(user.id, user);
    userIdByEmail.set(user.email, user.id);

    return user;
}