import { z } from 'zod';

const idSchema = z.string().uuid();
const validateParams = (schema) => {
    return (req, res, next) => {
        const result = schema.safeParse(req.params);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: 'Invalid route parameters',
                errors: result.error.flatten().fieldErrors,
            });
        }

        req.params = result.data;
        next();
    };
};

const childParamsSchema = z.object({
    childId: idSchema,
});

const moduleParamsSchema = z.object({
    childId: idSchema,
    moduleId: idSchema,
});

const levelParamsSchema = z.object({
    childId: idSchema,
    moduleId: idSchema,
    levelId: idSchema,
});

export const validateChildParams = validateParams(childParamsSchema);

export const validateModuleParams = validateParams(moduleParamsSchema);

export const validateLevelParams = validateParams(levelParamsSchema);