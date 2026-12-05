// Shared by teachers (own exams only) and admins (all exams).
import mongoose from 'mongoose';
import Exam from '../models/Exam.js';
import Question from '../models/Question.js';
import User from '../models/User.js';
import ExamAttempt from '../models/ExamAttempt.js';
import Result from '../models/Result.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { examStatus, escapeRegex } from '../utils/examStatus.js';
import { syncExamTotals } from '../services/examService.js';
import { listResults, summarize } from '../services/resultService.js';

const scope = (req) => (req.user.role === 'admin' ? {} : { createdBy: req.user._id });
const shape = (e, extra = {}) => ({ ...e.toObject(), id: e._id, status_live: examStatus(e), ...extra });

async function ownedExam(req, id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Invalid exam id', 400);
  const exam = await Exam.findOne({ _id: id, ...scope(req) });
  if (!exam) throw new AppError('Exam not found', 404);
  return exam;
}
const assertNoAttempts = async (examId) => {
  if (await ExamAttempt.exists({ exam: examId })) throw new AppError('Students have already attempted this exam, so its questions and scoring can no longer change.', 409);
};

/* ---------------- Exams ---------------- */
export const listExams = asyncHandler(async (req, res) => {
  const { q, status } = req.query;
  const filter = { ...scope(req) };
  if (['draft', 'published'].includes(status)) filter.status = status;
  if (q) filter.$or = [{ title: new RegExp(escapeRegex(q), 'i') }, { subject: new RegExp(escapeRegex(q), 'i') }];
  const exams = await Exam.find(filter).populate('createdBy', 'name').sort('-createdAt');
  const counts = await ExamAttempt.aggregate([{ $match: { exam: { $in: exams.map((e) => e._id) } } }, { $group: { _id: '$exam', n: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json({ exams: exams.map((e) => shape(e, { attemptCount: map.get(String(e._id)) || 0, owner: e.createdBy?.name })) });
});

export const getExam = asyncHandler(async (req, res) => res.json({ exam: shape(await ownedExam(req, req.params.id)) }));

export const createExam = asyncHandler(async (req, res) => {
  const b = req.body;
  let createdBy = req.user._id;
  if (req.user.role === 'admin' && b.teacherId) {
    const t = await User.findOne({ _id: b.teacherId, role: { $in: ['teacher', 'admin'] } });
    if (!t) throw new AppError('Selected teacher not found', 404);
    createdBy = t._id;
  }
  const exam = await Exam.create({
    title: b.title, subject: b.subject, description: b.description, instructions: b.instructions,
    startTime: b.startTime, endTime: b.endTime, duration: b.duration, passPercentage: b.passPercentage,
    negativeMarking: b.negativeMarking, shuffleQuestions: b.shuffleQuestions, shuffleOptions: b.shuffleOptions,
    status: 'draft', createdBy,
  });
  res.status(201).json({ exam: shape(exam) });
});

export const updateExam = asyncHandler(async (req, res) => {
  const exam = await ownedExam(req, req.params.id);
  const b = req.body;
  const locked = ['duration', 'negativeMarking', 'passPercentage'];
  if (locked.some((k) => b[k] !== undefined && b[k] !== exam[k])) await assertNoAttempts(exam._id);
  const fields = ['title', 'subject', 'description', 'instructions', 'startTime', 'endTime', 'duration', 'passPercentage', 'negativeMarking', 'shuffleQuestions', 'shuffleOptions', 'status'];
  fields.forEach((k) => { if (b[k] !== undefined) exam[k] = b[k]; });
  if (exam.status === 'published' && !exam.questionCount) throw new AppError('Add at least one question before publishing', 400);
  await exam.save();
  res.json({ exam: shape(exam) });
});

export const deleteExam = asyncHandler(async (req, res) => {
  const exam = await ownedExam(req, req.params.id);
  await Promise.all([
    Question.deleteMany({ exam: exam._id }),
    ExamAttempt.deleteMany({ exam: exam._id }),
    Result.deleteMany({ exam: exam._id }),
  ]);
  await exam.deleteOne();
  res.json({ message: 'Exam deleted' });
});

/* ---------------- Questions ---------------- */
export const listQuestions = asyncHandler(async (req, res) => {
  const exam = await ownedExam(req, req.params.id);
  const questions = await Question.find({ exam: exam._id }).select('+correctIndex').sort('createdAt');
  res.json({ exam: shape(exam), questions, locked: !!(await ExamAttempt.exists({ exam: exam._id })) });
});

export const createQuestion = asyncHandler(async (req, res) => {
  const exam = await ownedExam(req, req.body.examId);
  await assertNoAttempts(exam._id);
  const { text, options, correctIndex, marks, explanation } = req.body;
  const question = await Question.create({ exam: exam._id, text, options, correctIndex, marks, explanation });
  await syncExamTotals(exam._id);
  res.status(201).json({ question });
});

async function ownedQuestion(req) {
  const question = await Question.findById(req.params.id).select('+correctIndex');
  if (!question) throw new AppError('Question not found', 404);
  const exam = await ownedExam(req, question.exam);
  await assertNoAttempts(exam._id);
  return question;
}

export const updateQuestion = asyncHandler(async (req, res) => {
  const question = await ownedQuestion(req);
  ['text', 'options', 'correctIndex', 'marks', 'explanation'].forEach((k) => { if (req.body[k] !== undefined) question[k] = req.body[k]; });
  await question.save();
  await syncExamTotals(question.exam);
  res.json({ question });
});

export const deleteQuestion = asyncHandler(async (req, res) => {
  const question = await ownedQuestion(req);
  await question.deleteOne();
  await syncExamTotals(question.exam);
  res.json({ message: 'Question deleted' });
});

/* ---------------- Submissions & stats ---------------- */
export const submissions = asyncHandler(async (req, res) => {
  const createdBy = req.user.role === 'admin' ? undefined : req.user._id;
  res.json({ results: await listResults({ createdBy, examId: req.query.examId }) });
});

export const stats = asyncHandler(async (req, res) => {
  const createdBy = req.user.role === 'admin' ? undefined : req.user._id;
  const exams = await Exam.find(createdBy ? { createdBy } : {});
  const examIds = exams.map((e) => e._id);
  const [students, results] = await Promise.all([
    ExamAttempt.distinct('student', { exam: { $in: examIds } }),
    listResults({ createdBy }),
  ]);
  const summary = summarize(results);
  res.json({
    totalExams: exams.length,
    publishedExams: exams.filter((e) => e.status === 'published').length,
    enrolledStudents: students.length,
    completedExams: exams.filter((e) => e.status === 'published' && examStatus(e) === 'ended').length,
    averageScore: summary.average,
    submissions: results.length,
    ...summary,
  });
});
