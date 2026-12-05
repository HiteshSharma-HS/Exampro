import { Router } from 'express';
import { body, param } from 'express-validator';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/studentController.js';

const router = Router();
router.use(protect, authorize('student'));
const id = param('id').isMongoId().withMessage('Invalid id');

router.get('/dashboard', c.dashboard);
router.get('/exams', c.listExams);
router.get('/exams/:id', id, validate, c.getExam);
router.post('/exams/:id/start', id, validate, c.startExam);
router.post('/attempts/:id/answers', id, body('answers').isArray({ max: 500 }).withMessage('answers must be an array'), validate, c.saveAnswers);
router.post('/attempts/:id/submit', id, body('answers').optional().isArray({ max: 500 }), validate, c.submitAttempt);
router.get('/results', c.listResults);
router.get('/results/:id', id, validate, c.getResult);
router.get('/results/:id/pdf', id, validate, c.downloadResultPdf);
router.get('/history', c.history);

export default router;
