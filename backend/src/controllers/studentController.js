import mongoose from 'mongoose';
import Exam from '../models/Exam.js';
import Question from '../models/Question.js';
import ExamAttempt from '../models/ExamAttempt.js';
import Result from '../models/Result.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { examStatus } from '../utils/examStatus.js';
import { buildPaper, finalizeAttempt, settleExpiredAttempts } from '../services/examService.js';
import { streamResultPdf } from '../utils/pdf.js';

const GRACE_MS = 10 * 1000; // network slack for the final answer flush

const item = (exam, attempt, result) => {
  const status = examStatus(exam);
  let attemptStatus = attempt ? attempt.status : 'not_started';
  if (!attempt && status === 'ended') attemptStatus = 'missed';
  return {
    id: exam._id, title: exam.title, subject: exam.subject, description: exam.description,
    instructions: exam.instructions, startTime: exam.startTime, endTime: exam.endTime,
    duration: exam.duration, totalMarks: exam.totalMarks, questionCount: exam.questionCount,
    negativeMarking: exam.negativeMarking, passPercentage: exam.passPercentage,
    status, attemptStatus, resultId: result?._id || null, percentage: result?.percentage ?? null, passed: result?.passed ?? null,
  };
};

async function examItems(studentId) {
  await settleExpiredAttempts({ student: studentId });
  const [exams, attempts, results] = await Promise.all([
    Exam.find({ status: 'published', questionCount: { $gt: 0 } }).sort('startTime'),
    ExamAttempt.find({ student: studentId }).select('exam status'),
    Result.find({ student: studentId }).select('exam percentage passed'),
  ]);
  const aMap = new Map(attempts.map((a) => [String(a.exam), a]));
  const rMap = new Map(results.map((r) => [String(r.exam), r]));
  return exams.map((e) => item(e, aMap.get(String(e._id)), rMap.get(String(e._id))));
}

export const listExams = asyncHandler(async (req, res) => res.json({ exams: await examItems(req.user._id) }));

export const getExam = asyncHandler(async (req, res) => {
  const items = await examItems(req.user._id);
  const found = items.find((e) => String(e.id) === req.params.id);
  if (!found) throw new AppError('Exam not found', 404);
  res.json({ exam: found });
});

async function buildPayload(attempt, exam) {
  const questions = await Question.find({ exam: exam._id }); // correctIndex is excluded by schema
  const map = new Map(questions.map((q) => [String(q._id), q]));
  return {
    attemptId: attempt._id,
    serverTime: new Date(),
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    exam: { id: exam._id, title: exam.title, subject: exam.subject, duration: exam.duration, negativeMarking: exam.negativeMarking, totalMarks: exam.totalMarks },
    questions: attempt.paper.filter((p) => map.has(String(p.question))).map((p) => {
      const q = map.get(String(p.question));
      return { id: q._id, text: q.text, marks: q.marks, options: p.order.map((i) => q.options[i]), selected: p.selected, marked: p.marked };
    }),
  };
}

export const startExam = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Invalid exam id', 400);
  const exam = await Exam.findOne({ _id: req.params.id, status: 'published' });
  if (!exam || !exam.questionCount) throw new AppError('Exam not found', 404);

  let attempt = await ExamAttempt.findOne({ exam: exam._id, student: req.user._id });
  if (attempt) {
    if (attempt.status === 'submitted') throw new AppError('You have already submitted this exam', 409);
    if (attempt.expiresAt < new Date()) {
      await finalizeAttempt(attempt._id);
      throw new AppError('Your time for this exam is over. It was submitted automatically.', 409, { expired: true });
    }
    return res.json(await buildPayload(attempt, exam)); // resume
  }

  const now = new Date();
  if (now < exam.startTime) throw new AppError('This exam has not started yet', 403);
  if (now > exam.endTime) throw new AppError('This exam is closed', 403);

  const expiresAt = new Date(Math.min(now.getTime() + exam.duration * 60 * 1000, exam.endTime.getTime()));
  try {
    attempt = await ExamAttempt.create({ exam: exam._id, student: req.user._id, startedAt: now, expiresAt, paper: await buildPaper(exam) });
  } catch (e) {
    if (e.code !== 11000) throw e;
    attempt = await ExamAttempt.findOne({ exam: exam._id, student: req.user._id }); // double-click race
    if (!attempt || attempt.status === 'submitted') throw new AppError('You have already attempted this exam', 409);
  }
  res.status(201).json(await buildPayload(attempt, exam));
});

async function ownAttempt(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Invalid attempt id', 400);
  const attempt = await ExamAttempt.findOne({ _id: req.params.id, student: req.user._id });
  if (!attempt) throw new AppError('Attempt not found', 404);
  return attempt;
}

async function applyAnswers(attemptId, answers) {
  for (const a of answers.slice(0, 500)) {
    if (!mongoose.isValidObjectId(a.questionId)) continue;
    const $set = {};
    if ('selected' in a) {
      if (a.selected !== null && !(Number.isInteger(a.selected) && a.selected >= 0 && a.selected <= 3)) continue;
      $set['paper.$[p].selected'] = a.selected;
    }
    if ('marked' in a) $set['paper.$[p].marked'] = !!a.marked;
    if (!Object.keys($set).length) continue;
    await ExamAttempt.updateOne(
      { _id: attemptId, status: 'in_progress' },
      { $set },
      { arrayFilters: [{ 'p.question': new mongoose.Types.ObjectId(a.questionId) }] }
    );
  }
}

export const saveAnswers = asyncHandler(async (req, res) => {
  const attempt = await ownAttempt(req);
  if (attempt.status !== 'in_progress') throw new AppError('This attempt is already submitted', 409, { submitted: true });
  if (attempt.expiresAt < new Date()) {
    await finalizeAttempt(attempt._id);
    throw new AppError('Time is over. Your exam was submitted automatically.', 409, { expired: true });
  }
  await applyAnswers(attempt._id, Array.isArray(req.body.answers) ? req.body.answers : []);
  res.json({ saved: true, serverTime: new Date() });
});

const waitForResult = async (attemptId) => {
  for (let i = 0; i < 8; i++) {
    const r = await Result.findOne({ attempt: attemptId });
    if (r) return r;
    await new Promise((ok) => setTimeout(ok, 250));
  }
  return null;
};

export const submitAttempt = asyncHandler(async (req, res) => {
  const attempt = await ownAttempt(req);
  const alreadySubmitted = attempt.status === 'submitted';
  if (!alreadySubmitted) {
    // Accept the final answer flush only if it arrives within the allowed window
    if (Array.isArray(req.body.answers) && Date.now() <= attempt.expiresAt.getTime() + GRACE_MS) {
      await applyAnswers(attempt._id, req.body.answers);
    }
    await finalizeAttempt(attempt._id);
  }
  const result = await waitForResult(attempt._id);
  if (!result) throw new AppError('Result is being prepared. Please check your results in a moment.', 202);
  res.json({ alreadySubmitted, resultId: result._id, score: result.score, totalMarks: result.totalMarks, percentage: result.percentage, passed: result.passed });
});

/* ---------------- Results ---------------- */
const resultRow = (r) => ({
  id: r._id, exam: r.exam ? { id: r.exam._id, title: r.exam.title, subject: r.exam.subject } : null,
  score: r.score, totalMarks: r.totalMarks, percentage: r.percentage, correct: r.correct, wrong: r.wrong,
  unanswered: r.unanswered, passed: r.passed, timeTakenSeconds: r.timeTakenSeconds, submittedAt: r.submittedAt,
});

export const listResults = asyncHandler(async (req, res) => {
  await settleExpiredAttempts({ student: req.user._id });
  const results = await Result.find({ student: req.user._id }).select('-answers').populate('exam', 'title subject').sort('-submittedAt');
  res.json({ results: results.map(resultRow) });
});

export const getResult = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Invalid result id', 400);
  const result = await Result.findOne({ _id: req.params.id, student: req.user._id }).populate('exam');
  if (!result) throw new AppError('Result not found', 404);
  // Answer review is only available AFTER submission, when the result exists
  const attempt = await ExamAttempt.findById(result.attempt);
  const questions = await Question.find({ _id: { $in: result.answers.map((a) => a.question) } });
  const qMap = new Map(questions.map((q) => [String(q._id), q]));
  const order = attempt?.paper.map((p) => String(p.question)) || [];
  const review = [...result.answers]
    .sort((a, b) => order.indexOf(String(a.question)) - order.indexOf(String(b.question)))
    .map((a, i) => {
      const q = qMap.get(String(a.question));
      return q && { number: i + 1, text: q.text, options: q.options, selected: a.selected, correct: a.correct, isCorrect: a.isCorrect, marks: a.marks, explanation: q.explanation };
    })
    .filter(Boolean);
  res.json({ result: { ...resultRow(result), passPercentage: result.exam?.passPercentage, negativeMarking: result.exam?.negativeMarking }, review });
});

export const downloadResultPdf = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Invalid result id', 400);
  const result = await Result.findOne({ _id: req.params.id, student: req.user._id }).populate('exam');
  if (!result || !result.exam) throw new AppError('Result not found', 404);
  streamResultPdf(res, { result, exam: result.exam, student: req.user });
});

export const history = asyncHandler(async (req, res) => {
  await settleExpiredAttempts({ student: req.user._id });
  const attempts = await ExamAttempt.find({ student: req.user._id }).populate('exam', 'title subject duration').sort('-startedAt').select('-paper');
  const results = await Result.find({ student: req.user._id }).select('attempt score totalMarks percentage passed');
  const rMap = new Map(results.map((r) => [String(r.attempt), r]));
  res.json({
    history: attempts.map((a) => {
      const r = rMap.get(String(a._id));
      return { id: a._id, exam: a.exam, startedAt: a.startedAt, submittedAt: a.submittedAt, status: a.status, resultId: r?._id || null, score: r?.score ?? null, totalMarks: r?.totalMarks ?? null, percentage: r?.percentage ?? null, passed: r?.passed ?? null };
    }),
  });
});

export const dashboard = asyncHandler(async (req, res) => {
  const items = await examItems(req.user._id);
  const results = await Result.find({ student: req.user._id }).select('-answers').populate('exam', 'title subject').sort('-submittedAt');
  const avg = results.length ? results.reduce((s, r) => s + r.percentage, 0) / results.length : 0;
  res.json({
    stats: {
      attempted: items.filter((e) => ['submitted', 'in_progress'].includes(e.attemptStatus)).length,
      completed: results.length,
      averageScore: Math.round(avg * 10) / 10,
      upcoming: items.filter((e) => e.status === 'upcoming').length,
      available: items.filter((e) => e.status === 'live' && e.attemptStatus !== 'submitted').length,
    },
    upcoming: items.filter((e) => e.status === 'upcoming').slice(0, 4),
    available: items.filter((e) => e.status === 'live' && e.attemptStatus !== 'submitted').slice(0, 4),
    recentResults: results.slice(0, 5).map(resultRow),
    performance: [...results].reverse().slice(-10).map((r) => ({ name: r.exam?.title?.slice(0, 14) || 'Exam', score: r.percentage })),
  });
});
