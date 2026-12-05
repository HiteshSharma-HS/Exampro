import User from '../models/User.js';
import Exam from '../models/Exam.js';
import Question from '../models/Question.js';
import ExamAttempt from '../models/ExamAttempt.js';
import Result from '../models/Result.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { publicUser } from '../utils/token.js';
import { escapeRegex } from '../utils/examStatus.js';
import { listResults, summarize } from '../services/resultService.js';

export const listUsers = asyncHandler(async (req, res) => {
  const { q, role, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (['admin', 'teacher', 'student'].includes(role)) filter.role = role;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { rollNumber: rx }];
  }
  const p = Math.max(1, parseInt(page) || 1);
  const l = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const [users, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip((p - 1) * l).limit(l),
    User.countDocuments(filter),
  ]);
  res.json({ users: users.map(publicUser), total, page: p, pages: Math.max(1, Math.ceil(total / l)) });
});

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, rollNumber, course, phone } = req.body;
  const user = await User.create({ name, email, password, role, rollNumber, course, phone });
  res.status(201).json({ user: publicUser(user) });
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  const self = String(user._id) === String(req.user._id);
  const { name, isActive, role, password } = req.body;
  if (self && (isActive === false || (role && role !== user.role))) throw new AppError('You cannot disable or change the role of your own account', 400);
  if (name !== undefined) user.name = name;
  if (typeof isActive === 'boolean') user.isActive = isActive;
  if (role) user.role = role;
  if (password) user.password = password;
  await user.save();
  res.json({ user: publicUser(user) });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  if (String(user._id) === String(req.user._id)) throw new AppError('You cannot delete your own account', 400);
  if (user.role !== 'student' && (await Exam.exists({ createdBy: user._id }))) {
    throw new AppError('This user owns exams. Delete or reassign them first.', 409);
  }
  await Promise.all([ExamAttempt.deleteMany({ student: user._id }), Result.deleteMany({ student: user._id })]);
  await user.deleteOne();
  res.json({ message: 'User deleted' });
});

export const results = asyncHandler(async (req, res) => {
  res.json({ results: await listResults({ examId: req.query.examId }) });
});

export const analytics = asyncHandler(async (req, res) => {
  const [students, teachers, admins, exams, publishedExams, attempts] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'teacher' }),
    User.countDocuments({ role: 'admin' }),
    Exam.countDocuments(),
    Exam.countDocuments({ status: 'published' }),
    ExamAttempt.countDocuments(),
  ]);
  const allResults = await listResults();
  const summary = summarize(allResults);

  // Last 6 months of activity
  const start = new Date();
  start.setDate(1); start.setHours(0, 0, 0, 0); start.setMonth(start.getMonth() - 5);
  const group = { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, count: { $sum: 1 } };
  const [attemptAgg, examAgg] = await Promise.all([
    ExamAttempt.aggregate([{ $match: { createdAt: { $gte: start } } }, { $group: group }]),
    Exam.aggregate([{ $match: { createdAt: { $gte: start } } }, { $group: group }]),
  ]);
  const monthly = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    const find = (agg) => agg.find((a) => a._id.y === d.getFullYear() && a._id.m === d.getMonth() + 1)?.count || 0;
    monthly.push({ month: d.toLocaleString('en', { month: 'short' }), attempts: find(attemptAgg), exams: find(examAgg) });
  }

  res.json({
    totals: { students, teachers, admins, exams, publishedExams, attempts, results: allResults.length },
    averageScore: summary.average,
    monthly,
    distribution: summary.distribution,
    participation: summary.perExam.sort((a, b) => b.attempts - a.attempts).slice(0, 6),
    passFail: [{ name: 'Passed', value: summary.passed }, { name: 'Failed', value: summary.failed }],
  });
});
