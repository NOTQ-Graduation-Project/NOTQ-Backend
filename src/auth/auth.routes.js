import { Router } from 'express';
import { register, login } from '../auth/auth.controller.js';

const authRouter = Router();

/**
 * @route  POST /api/auth/register
 * @access Public
 * @body   { username, email, password, confirmPassword }
 */
authRouter.post('/register', register);

/**
 * @route  POST /api/auth/login
 * @access Public
 * @body   { email, password }
 */
authRouter.post('/login', login);

export default authRouter;
