import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  createChild,
  deleteChild,
  getChildAvatarOptions,
  getChild,
  getChildren,
  updateChild,
} from './children.controller.js';

const childrenRouter = Router();

childrenRouter.use(authenticate);
childrenRouter.post('/', createChild);
childrenRouter.get('/', getChildren);
childrenRouter.get('/avatar-options', getChildAvatarOptions);
childrenRouter.get('/:id', getChild);
childrenRouter.patch('/:id', updateChild);
childrenRouter.delete('/:id', deleteChild);

export default childrenRouter;
