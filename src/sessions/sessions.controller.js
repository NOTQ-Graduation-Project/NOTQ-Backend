import * as service from './sessions.service.js';

const sendSuccess = (res, data, statusCode = 200) => {
    return res.status(statusCode).json({
        success: true,
        data,
    });
};

const getParentId = (req, res) => {
    const parentId = req.user?.sub;

    if (!parentId) {
        res.status(401).json({
            success: false,
            message: 'Unauthorized',
        });

        return null;
    }

    return parentId;
};

export const startSession = async (req, res, next) => {
    try {
        const parentId = getParentId(req, res);

        if (!parentId) return;

        const { childId } = req.params;

        const data = await service.startSession(
            childId,
            parentId,
        );

        return sendSuccess(res, data, 201);
    } catch (error) {
        next(error);
    }
};

export const getActiveSession = async (req, res, next) => {
    try {
        const parentId = getParentId(req, res);

        if (!parentId) return;

        const { childId } = req.params;

        const data = await service.getActiveSession(
            childId,
            parentId,
        );

        return sendSuccess(res, data);
    } catch (error) {
        next(error);
    }
};

export const getSessions = async (req, res, next) => {
    try {
        const parentId = getParentId(req, res);

        if (!parentId) return;

        const { childId } = req.params;

        const data = await service.getSessions(
            childId,
            parentId,
        );

        return sendSuccess(res, data);
    } catch (error) {
        next(error);
    }
};

export const getSession = async (req, res, next) => {
    try {
        const parentId = getParentId(req, res);

        if (!parentId) return;

        const { childId, sessionId } = req.params;

        const data = await service.getSession(
            childId,
            parentId,
            sessionId,
        );

        return sendSuccess(res, data);
    } catch (error) {
        next(error);
    }
};

export const completeSession = async (req, res, next) => {
    try {
        const parentId = getParentId(req, res);

        if (!parentId) return;

        const { childId, sessionId } = req.params;

        const data = await service.completeSession(
            childId,
            parentId,
            sessionId,
        );

        return sendSuccess(res, data);
    } catch (error) {
        next(error);
    }
};

export const abandonSession = async (req, res, next) => {
    try {
        const parentId = getParentId(req, res);

        if (!parentId) return;

        const { childId, sessionId } = req.params;

        const data = await service.abandonSession(
            childId,
            parentId,
            sessionId,
        );

        return sendSuccess(res, data);
    } catch (error) {
        next(error);
    }
};