import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/publicController.js';

const router = Router();
router.get('/stats', c.stats);
router.get('/exams', c.upcomingExams);
router.post('/contact', rateLimit({ windowMs: 60 * 60 * 1000, limit: 10 }), [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Enter your name'),
  body('email').trim().isEmail().withMessage('Enter a valid email'),
  body('message').trim().isLength({ min: 10, max: 2000 }).withMessage('Message must be 10-2000 characters'),
], validate, c.contact);
export default router;
