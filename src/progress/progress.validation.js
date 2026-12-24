const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const validateChildId = (req, res, next) => {
  if (!uuidPattern.test(req.params.childId ?? '')) {
    return res.status(422).json({
      success: false,
      message: 'childId must be a valid UUID',
    });
  }

  return next();
};
