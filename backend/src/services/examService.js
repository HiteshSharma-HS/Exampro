import crypto from 'crypto';
import Exam from '../models/Exam.js';
import Question from '../models/Question.js';
import ExamAttempt from '../models/ExamAttempt.js';
import Result from '../models/Result.js';

export const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const round2 = (n) => Math.round(n * 100) / 100;

/** Keeps exam.totalMarks and exam.questionCount in sync with its question bank. */
export async function syncExamTotals(examId) {
  const [agg] = await Question.aggregate([
    { $match: { exam: examId } },
    { $group: { _id: null, count: { $sum: 1 }, marks: { $sum: '$marks' } } },
  ]);
  const update = { questionCount: agg?.count || 0, totalMarks: agg?.marks || 0 };
  // An exam with no questions can never stay published
  if (!update.questionCount) update.status = 'draft';
  await Exam.updateOne({ _id: examId }, update);
}

/** Builds the per-student paper: shuffled question order and shuffled option order (stored server-side). */
export async function buildPaper(exam) {
  const questions = await Question.find({ exam: exam._id }).select('_id');
  const ids = exam.shuffleQuestions ? shuffle(questions) : questions;
  return ids.map((q) => ({
    question: q._id,
    order: exam.shuffleOptions ? shuffle([0, 1, 2, 3]) : [0, 1, 2, 3],
    selected: null,
    marked: false,
  }));
}

/**
 * Atomically closes an in-progress attempt and calculates the score on the server.
 * Returns null when the attempt was already submitted (prevents double submission).
 */
export async function finalizeAttempt(attemptId) {
  const now = new Date();
  const attempt = await ExamAttempt.findOneAndUpdate(
    { _id: attemptId, status: 'in_progress' },
    { $set: { status: 'submitted', submittedAt: now } },
    { new: true }
  );
  if (!attempt) return null;

  const exam = await Exam.findById(attempt.exam);
  const questions = await Question.find({ _id: { $in: attempt.paper.map((p) => p.question) } }).select('+correctIndex');
  const map = new Map(questions.map((q) => [String(q._id), q]));

  let score = 0, total = 0, correct = 0, wrong = 0, unanswered = 0;
  const answers = [];
  for (const p of attempt.paper) {
    const q = map.get(String(p.question));
    if (!q) continue;
    total += q.marks;
    const answered = Number.isInteger(p.selected) && p.selected >= 0 && p.selected < p.order.length;
    if (!answered) {
      unanswered++;
      answers.push({ question: q._id, selected: null, correct: q.correctIndex, isCorrect: false, marks: 0 });
      continue;
    }
    const selected = p.order[p.selected];
    const isCorrect = selected === q.correctIndex;
    const marks = isCorrect ? q.marks : -q.marks * (exam.negativeMarking || 0);
    score += marks;
    isCorrect ? correct++ : wrong++;
    answers.push({ question: q._id, selected, correct: q.correctIndex, isCorrect, marks: round2(marks) });
  }

  score = round2(Math.max(0, score));
  const percentage = total ? round2((score / total) * 100) : 0;
  const finishedAt = Math.min(now.getTime(), attempt.expiresAt.getTime());

  return Result.create({
    attempt: attempt._id,
    exam: exam._id,
    student: attempt.student,
    score,
    totalMarks: round2(total),
    percentage,
    correct,
    wrong,
    unanswered,
    passed: percentage >= exam.passPercentage,
    timeTakenSeconds: Math.max(0, Math.round((finishedAt - attempt.startedAt.getTime()) / 1000)),
    submittedAt: new Date(finishedAt),
    answers,
  });
}

/** Submits every attempt whose time ran out (called on a timer and when a student loads their data). */
export async function settleExpiredAttempts(filter = {}) {
  const expired = await ExamAttempt.find({ ...filter, status: 'in_progress', expiresAt: { $lt: new Date() } })
    .select('_id')
    .limit(200);
  for (const a of expired) {
    try { await finalizeAttempt(a._id); } catch (e) { console.error('Auto-submit failed', e.message); }
  }
}
