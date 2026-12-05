import { Router } from 'express';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/manageController.js';

const id = param('id').isMongoId().withMessage('Invalid id');

const examRules = (optional) => {
  const o = (chain) => (optional ? chain.optional() : chain);
  return [
    o(body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3-120 characters')),
    o(body('subject').trim().isLength({ min: 1, max: 80 }).withMessage('Subject is required')),
    body('description').optional().isString().isLength({ max: 600 }),
    body('instructions').optional().isString().isLength({ max: 2000 }),
    o(body('startTime').isISO8601().withMessage('Valid start time is required')),
    o(body('endTime').isISO8601().withMessage('Valid end time is required')),
    body('endTime').custom((v, { req }) => !req.body.startTime || !v || new Date(v) > new Date(req.body.startTime)).withMessage('End time must be after start time'),
    o(body('duration').isInt({ min: 1, max: 600 }).withMessage('Duration must be 1-600 minutes')).toInt(),
    body('passPercentage').optional().isFloat({ min: 0, max: 100 }).withMessage('Pass percentage must be 0-100').toFloat(),
    body('negativeMarking').optional().isFloat({ min: 0, max: 1 }).withMessage('Negative marking must be between 0 and 1').toFloat(),
    body('shuffleQuestions').optional().isBoolean().toBoolean(),
    body('shuffleOptions').optional().isBoolean().toBoolean(),
  ];
};

const questionRules = (optional) => {
  const o = (chain) => (optional ? chain.optional() : chain);
  return [
    o(body('text').trim().isLength({ min: 5, max: 1000 }).withMessage('Question must be 5-1000 characters')),
    o(body('options').isArray({ min: 4, max: 4 }).withMessage('Provide exactly four options')),
    body('options.*').optional().isString().trim().notEmpty().withMessage('Options cannot be empty'),
    o(body('correctIndex').isInt({ min: 0, max: 3 }).withMessage('Pick the correct option')).toInt(),
    body('marks').optional().isFloat({ min: 0.5, max: 100 }).withMessage('Marks must be 0.5-100').toFloat(),
    body('explanation').optional().isString().isLength({ max: 600 }),
  ];
};

// Mounted under both /api/teacher (own data) and /api/admin (all data)
const router = Router();
router.get('/exams', c.listExams);
router.post('/exams', examRules(false), validate, c.createExam);
router.get('/exams/:id', id, validate, c.getExam);
router.put('/exams/:id', id, examRules(true), body('status').optional().isIn(['draft', 'published']), validate, c.updateExam);
router.delete('/exams/:id', id, validate, c.deleteExam);
router.get('/exams/:id/questions', id, validate, c.listQuestions);
router.post('/questions', body('examId').isMongoId().withMessage('Valid exam is required'), questionRules(false), validate, c.createQuestion);
router.put('/questions/:id', id, questionRules(true), validate, c.updateQuestion);
router.delete('/questions/:id', id, validate, c.deleteQuestion);
router.get('/submissions', c.submissions);
router.get('/stats', c.stats);

export default router;
