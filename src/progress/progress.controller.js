import { getChildProgress as getChildProgressService } from './progress.service.js';

export const getChildProgress = async (req, res, next) => {
  try {
    const data = await getChildProgressService(req.params.childId, req.user.sub);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};
