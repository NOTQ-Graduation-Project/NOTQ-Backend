import prisma from '../db/prisma.js';
import {
  childAvatarValues,
  createChildSchema,
  updateChildSchema,
} from './children.schema.js';

const defaultAvatar = 'DEFAULT_CHILD_AVATAR';

const error = (message, statusCode) => Object.assign(new Error(message), { statusCode });

const isUuid = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const validateOrThrow = (schema, body) => {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw error(result.error.issues.map((issue) => issue.message).join(', '), 422);
  }
  return result.data;
};

const ageToEnum = { 3: 'THREE', 4: 'FOUR', 5: 'FIVE' };
const ageFromEnum = { THREE: 3, FOUR: 4, FIVE: 5 };
const questionnaireSelection = {
  speaks_arabic: true,
  is_completed: true,
};

const toChildResponse = (child) => ({
  id: child.id,
  display_name: child.display_name,
  age: child.age === null ? null : ageFromEnum[child.age],
  speaks_arabic: child.questionnaire?.speaks_arabic ?? null,
  questionnaire_completed: child.questionnaire?.is_completed ?? false,
  avatar: child.avatar ?? defaultAvatar,
  screen_time_enabled: child.screen_time_enabled,
  daily_limit_minutes: child.daily_limit_minutes,
});

const getOwnedChild = async (childId, parentId) => {
  if (!isUuid(childId)) throw error('id must be a valid UUID', 422);

  const child = await prisma.childProfile.findUnique({
    where: { id: childId },
    include: { questionnaire: { select: questionnaireSelection } },
  });

  if (!child) throw error('Child not found', 404);
  if (child.parent_id !== parentId) throw error('You do not have access to this child', 403);
  return child;
};

const toChildData = ({ speaks_arabic, age, ...data }) => ({
  ...data,
  ...(age !== undefined && { age: age === null ? null : ageToEnum[age] }),
});

export const createChild = async (req, res, next) => {
  try {
    const values = validateOrThrow(createChildSchema, req.body);
    const child = await prisma.$transaction(async (tx) => {
      const created = await tx.childProfile.create({
        data: { parent_id: req.user.sub, ...toChildData(values) },
      });
      if (values.speaks_arabic !== undefined) {
        await tx.childQuestionnaire.create({
          data: { child_id: created.id, speaks_arabic: values.speaks_arabic },
        });
      }
      return tx.childProfile.findUnique({
        where: { id: created.id },
        include: { questionnaire: { select: questionnaireSelection } },
      });
    });
    res.status(201).json({ success: true, data: { child: toChildResponse(child) } });
  } catch (err) {
    next(err);
  }
};

export const getChildren = async (req, res, next) => {
  try {
    const children = await prisma.childProfile.findMany({
      where: { parent_id: req.user.sub },
      orderBy: { display_name: 'asc' },
      include: { questionnaire: { select: questionnaireSelection } },
    });
    res.json({ success: true, data: { children: children.map(toChildResponse) } });
  } catch (err) {
    next(err);
  }
};

export const getChildAvatarOptions = (_req, res) => {
  res.json({
    success: true,
    data: { avatars: childAvatarValues },
  });
};

export const getChild = async (req, res, next) => {
  try {
    const child = await getOwnedChild(req.params.id, req.user.sub);
    res.json({ success: true, data: { child: toChildResponse(child) } });
  } catch (err) {
    next(err);
  }
};

export const updateChild = async (req, res, next) => {
  try {
    await getOwnedChild(req.params.id, req.user.sub);
    const values = validateOrThrow(updateChildSchema, req.body);
    if (Object.keys(values).length === 0) throw error('At least one field is required', 422);

    const child = await prisma.$transaction(async (tx) => {
      await tx.childProfile.update({
        where: { id: req.params.id },
        data: toChildData(values),
      });
      if (values.speaks_arabic !== undefined) {
        await tx.childQuestionnaire.upsert({
          where: { child_id: req.params.id },
          create: { child_id: req.params.id, speaks_arabic: values.speaks_arabic },
          update: { speaks_arabic: values.speaks_arabic },
        });
      }
      return tx.childProfile.findUnique({
        where: { id: req.params.id },
        include: { questionnaire: { select: questionnaireSelection } },
      });
    });
    res.json({ success: true, data: { child: toChildResponse(child) } });
  } catch (err) {
    next(err);
  }
};

export const deleteChild = async (req, res, next) => {
  try {
    await getOwnedChild(req.params.id, req.user.sub);
    await prisma.childProfile.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Child profile deleted successfully' });
  } catch (err) {
    next(err);
  }
};
