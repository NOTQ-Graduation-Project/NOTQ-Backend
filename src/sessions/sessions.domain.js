const createConflictError = (message) => {
    const error = new Error(message);
    error.statusCode = 409;
    return error;
};

// A child cannot start another session while one is active.
export const assertCanStartSession = (activeSession) => {
    if (activeSession) {
        throw createConflictError(
            'The child already has an active learning session.',
        );
    }
};

// Only an IN_PROGRESS session can be completed or abandoned.
export const assertSessionIsInProgress = (session) => {
    if (!session) {
        const error = new Error('Learning session not found.');
        error.statusCode = 404;
        throw error;
    }

    if (session.status !== 'IN_PROGRESS') {
        const error = new Error(
            'Learning session is no longer active.'
        );
        error.statusCode = 409;
        throw error;
    }
};