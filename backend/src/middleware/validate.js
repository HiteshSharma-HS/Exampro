import { validationResult } from 'express-validator';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const list = errors.array();
  res.status(422).json({ message: list[0].msg, errors: list.map((e) => ({ field: e.path, message: e.msg })) });
};
