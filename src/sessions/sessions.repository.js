import prisma from '../db/prisma.js';

const sessionFields = {
    id: true,
    child_id: true,
    started_at: true,
    ended_at: true,
    status: true,
};

export const findOwnedChild = (childId, parentId) => {
    return prisma.childProfile.findFirst({
        where: {
            id: childId,
            parent_id: parentId,
        },
        select: {
            id: true,
        },
    });
};

export const findActiveSession = (childId) => {
    return prisma.learningSession.findFirst({
        where: {
            child_id: childId,
            status: 'IN_PROGRESS',
        },
        orderBy: {
            started_at: 'desc',
        },
        select: sessionFields,
    });
};

export const createSession = (childId) => {
    return prisma.learningSession.create({
        data: {
            child_id: childId,
        },
        select: sessionFields,
    });
};

export const findSessionsByChild = (childId) => {
    return prisma.learningSession.findMany({
        where: {
            child_id: childId,
        },
        orderBy: {
            started_at: 'desc',
        },
        select: sessionFields,
    });
};

export const findSessionById = (sessionId, childId) => {
    return prisma.learningSession.findFirst({
        where: {
            id: sessionId,
            child_id: childId,
        },
        select: sessionFields,
    });
};

export const finishSession = (sessionId, childId, status) => {
    return prisma.learningSession.updateMany({
        where: {
            id: sessionId,
            child_id: childId,
            status: 'IN_PROGRESS',
        },
        data: {
            status,
            ended_at: new Date(),
        },
    });
};