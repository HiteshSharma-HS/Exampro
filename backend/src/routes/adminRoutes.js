import { Router } from 'express';
import { body, param } from 'express-validator';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import manageRoutes from './manageRoutes.js';
import * as c from '../controllers/adminController.js';

const router = Router();
router.use(protect, authorize('admin'));

const pw = body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters');

router.get('/users', c.listUsers);
router.post('/users', [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Enter a name'),
  body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail({ gmail_remove_dots: false }),
  pw,
  body('role').isIn(['admin', 'teacher', 'student']).withMessage('Role must be admin, teacher or student'),
], validate, c.createUser);
router.put('/users/:id', param('id').isMongoId(), body('role').optional().isIn(['admin', 'teacher', 'student']), body('isActive').optional().isBoolean().toBoolean(), body('password').optional({ values: 'falsy' }).isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters'), validate, c.updateUser);
router.delete('/users/:id', param('id').isMongoId(), validate, c.deleteUser);
router.get('/analytics', c.analytics);
router.get('/results', c.results);
router.use('/', manageRoutes); // exams + questions + submissions for every teacher

export default router;
