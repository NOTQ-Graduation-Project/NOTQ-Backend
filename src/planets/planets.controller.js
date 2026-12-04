import { getChildPlanets as getChildPlanetsService } from './planets.service.js';

export const getChildPlanets = async (req, res, next) => {
  try {
    const data = await getChildPlanetsService(req.params.childId, req.user.sub);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};
