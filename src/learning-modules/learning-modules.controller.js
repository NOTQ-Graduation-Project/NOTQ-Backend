import * as service from './learning-modules.service.js';

const handleResponse = (res, data) => {
    if (data === null) {
        return res.status(404).json({
            success: false,
            message: 'Child or learning resource not found',
        });
    }

    return res.status(200).json({
        success: true,
        data,
    });
};

export const getLearningModules = async (req, res, next) => {
    try {
        const { childId } = req.params;
        const parentId = req.user?.sub;
        if (!parentId) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized',
            });
        }

        const data = await service.getLearningModules(childId, parentId);

        return handleResponse(res, data);
    } catch (error) {
        next(error);
    }
};

export const getLearningModule = async (req, res, next) => {
    try {
        const { childId, moduleId } = req.params;
        const parentId = req.user?.sub;
        if (!parentId) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized',
            });
        }

        const data = await service.getLearningModule(
            childId,
            parentId,
            moduleId,
        );

        return handleResponse(res, data);
    } catch (error) {
        next(error);
    }
};

export const getLearningLevels = async (req, res, next) => {
    try {
        const { childId, moduleId } = req.params;
        const parentId = req.user?.sub;
        if (!parentId) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized',
            });
        }

        const data = await service.getLearningLevels(
            childId,
            parentId,
            moduleId,
        );

        return handleResponse(res, data);
    } catch (error) {
        next(error);
    }
};

export const getLearningActivities = async (req, res, next) => {
    try {
        const { childId, moduleId, levelId } = req.params;
        const parentId = req.user?.sub;

        if (!parentId) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized',
            });
        }

        const data = await service.getLearningActivities(
            childId,
            parentId,
            moduleId,
            levelId,
        );

        return handleResponse(res, data);
    } catch (error) {
        next(error);
    }
};