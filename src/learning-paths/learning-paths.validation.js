const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const validateUuid = (param) => (req, res, next) => {
  if (!uuidPattern.test(req.params[param] ?? '')) {
    return res.status(422).json({
      success: false,
      message: `${param} must be a valid UUID`,
    });
  }

  return next();
};

export const validateChildId = validateUuid('childId');
export const validatePathId = validateUuid('pathId');
export const validateLevelId = validateUuid('levelId');
