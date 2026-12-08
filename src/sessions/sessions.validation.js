import { z } from 'zod';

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
    childId: z.string().uuid(),
});

const sessionParamsSchema = z.object({
    childId: z.string().uuid(),
    sessionId: z.string().uuid(),
});

export const validateChildParams = validateParams(
    childParamsSchema,
);

export const validateSessionParams = validateParams(
    sessionParamsSchema,
);