import * as repository from './learning-modules.repository.js';

const verifyChildOwnership = async (childId, parentId) => {
    const child = await repository.findOwnedChild(childId, parentId);

    return Boolean(child);
};

export const getLearningModules = async (childId, parentId) => {
    const isOwner = await verifyChildOwnership(childId, parentId);

    if (!isOwner) {
        return null;
    }

    return repository.findPublishedModules();
};

export const getLearningModule = async (
    childId,
    parentId,
    moduleId,
) => {
    const isOwner = await verifyChildOwnership(childId, parentId);

    if (!isOwner) {
        return null;
    }

    return repository.findPublishedModuleById(moduleId);
};

export const getLearningLevels = async (
    childId,
    parentId,
    moduleId,
) => {
    const isOwner = await verifyChildOwnership(childId, parentId);

    if (!isOwner) {
        return null;
    }

    const learningModule =
        await repository.findPublishedModuleById(moduleId);

    if (!learningModule) {
        return null;
    }

    return repository.findPublishedLevels(moduleId);
};

export const getLearningActivities = async (
    childId,
    parentId,
    moduleId,
    levelId,
) => {
    const isOwner = await verifyChildOwnership(childId, parentId);

    if (!isOwner) {
        return null;
    }

    const learningModule =
        await repository.findPublishedModuleById(moduleId);

    if (!learningModule) {
        return null;
    }

    const learningLevel = await repository.findPublishedLevel(
        levelId,
        moduleId,
    );

    if (!learningLevel) {
        return null;
    }

    return repository.findPublishedActivities(levelId);
};