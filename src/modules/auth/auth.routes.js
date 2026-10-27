import { Router } from "express";

import {
    register,
    login,
    me,
} from "./auth.controller.js";

import {
    registerSchema,
    loginSchema,
} from "./auth.validation.js";

import { authenticate } from "../../middleware/authenticate.js";

const router = Router();

function validateBody(schema) {
    return (req, res, next) => {
        const result = schema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                error: "Validation failed",
                details: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message,
                })),
            });
        }

        req.body = result.data;
        return next();
    };
}

router.post("/register", validateBody(registerSchema), register);
router.post("/login", validateBody(loginSchema), login);
router.get("/me", authenticate, me);

export default router;