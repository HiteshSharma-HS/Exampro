import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import * as c from '../controllers/authController.js';

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts. Try again in a few minutes.' } });
const router = Router();

const password = body('password').isString().isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters')
  .matches(/[A-Za-z]/).withMessage('Password needs at least one letter').matches(/\d/).withMessage('Password needs at least one number');

router.post('/register', limiter, [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Enter your full name'),
  body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail({ gmail_remove_dots: false }),
  password,
  body('confirmPassword').custom((v, { req }) => v === req.body.password).withMessage('Passwords do not match'),
  body('rollNumber').optional({ values: 'falsy' }).trim().isLength({ max: 40 }),
  body('course').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
  body('phone').optional({ values: 'falsy' }).trim().matches(/^[0-9+\-\s]{7,20}$/).withMessage('Enter a valid phone number'),
], validate, c.register);

router.post('/login', limiter, [
  body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isString().notEmpty().withMessage('Password is required'),
], validate, c.login);

router.post('/logout', c.logout);
router.get('/me', protect, c.me);
router.post('/forgot-password', limiter, [body('email').trim().isEmail().withMessage('Enter a valid email')], validate, c.forgotPassword);
router.post('/reset-password/:token', limiter, [password], validate, c.resetPassword);

export default router;
