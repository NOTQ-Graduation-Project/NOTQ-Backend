import prisma from '../db/prisma.js';

export const findOwnedChild = (childId, parentId) => {
    return prisma.childProfile.findFirst({
        where: {
            childId,
            parentId,
        },
        select: {
            childId: true,
        },
    });
};

export const findPublishedModules = () => {
    return prisma.learningModule.findMany({
        where: {
            isPublished: true,
        },
        orderBy: {
            position: 'asc',
        },
        select: {
            moduleId: true,
            title: true,
            description: true,
            position: true,
        },
    });
};

export const findPublishedModuleById = (moduleId) => {
    return prisma.learningModule.findFirst({
        where: {
            moduleId,
            isPublished: true,
        },
        select: {
            moduleId: true,
            title: true,
            description: true,
            position: true,
        },
    });
};

export const findPublishedLevels = (moduleId) => {
    return prisma.learningLevel.findMany({
        where: {
            moduleId,
            isPublished: true,
        },
        orderBy: {
            position: 'asc',
        },
        select: {
            levelId: true,
            moduleId: true,
            title: true,
            description: true,
            position: true,
        },
    });
};

export const findPublishedLevel = (levelId, moduleId) => {
    return prisma.learningLevel.findFirst({
        where: {
            levelId,
            moduleId,
            isPublished: true,
        },
        select: {
            levelId: true,
            moduleId: true,
        },
    });
};

export const findPublishedActivities = (levelId) => {
    return prisma.learningActivity.findMany({
        where: {
            levelId,
            isPublished: true,
        },
        orderBy: {
            position: 'asc',
        },
        select: {
            activityId: true,
            levelId: true,
            title: true,
            description: true,
            position: true,
        },
    });
};