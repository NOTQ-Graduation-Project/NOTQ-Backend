import * as repository from './sessions.repository.js';

import {
    assertCanStartSession,
    assertSessionIsInProgress,
} from './sessions.domain.js';

const notFoundError = (message) => {
    const error = new Error(message);
    error.statusCode = 404;
    return error;
};

const conflictError = (message) => {
    const error = new Error(message);
    error.statusCode = 409;
    return error;
};

const verifyChildOwnership = async (childId, parentId) => {
    const child = await repository.findOwnedChild(
        childId,
        parentId,
    );

    if (!child) {
        throw notFoundError('Child not found.');
    }
};

export const startSession = async (childId, parentId) => {
    await verifyChildOwnership(childId, parentId);

    const activeSession = await repository.findActiveSession(childId);

    assertCanStartSession(activeSession);

    try {
        return await repository.createSession(childId);
    } catch (error) {
        if (error?.code === 'P2002') {
            throw conflictError('The child already has an active learning session.');
        }

        throw error;
    }
};

export const getActiveSession = async (childId, parentId) => {
    await verifyChildOwnership(childId, parentId);

    return repository.findActiveSession(childId);
};

export const getSessions = async (childId, parentId) => {
    await verifyChildOwnership(childId, parentId);

    return repository.findSessionsByChild(childId);
};

export const getSession = async (
    childId,
    parentId,
    sessionId,
) => {
    await verifyChildOwnership(childId, parentId);

    const session = await repository.findSessionById(
        sessionId,
        childId,
    );

    if (!session) {
        throw notFoundError('Session not found.');
    }

    return session;
};

const finishSession = async (
    childId,
    parentId,
    sessionId,
    status,
) => {
    await verifyChildOwnership(childId, parentId);

    const session = await repository.findSessionById(
        sessionId,
        childId,
    );

    if (!session) {
        throw notFoundError('Session not found.');
    }

    assertSessionIsInProgress(session);

    const result = await repository.finishSession(
        sessionId,
        childId,
        status,
    );

    if (result.count === 0) {
        throw conflictError(
            'The session has already been updated.',
        );
    }

    return repository.findSessionById(sessionId, childId);
};

export const completeSession = (
    childId,
    parentId,
    sessionId,
) => {
    return finishSession(
        childId,
        parentId,
        sessionId,
        'COMPLETED',
    );
};

export const abandonSession = (
    childId,
    parentId,
    sessionId,
) => {
    return finishSession(
        childId,
        parentId,
        sessionId,
        'ABANDONED',
    );
};