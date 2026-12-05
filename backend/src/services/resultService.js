import Result from '../models/Result.js';
import Exam from '../models/Exam.js';

export async function listResults({ createdBy, examId } = {}) {
  const filter = {};
  if (createdBy) filter.exam = { $in: await Exam.find({ createdBy }).distinct('_id') };
  if (examId) {
    if (filter.exam && !filter.exam.$in.some((id) => String(id) === String(examId))) return [];
    filter.exam = examId;
  }
  const results = await Result.find(filter)
    .select('-answers')
    .populate('student', 'name email rollNumber')
    .populate('exam', 'title subject')
    .sort('-submittedAt')
    .limit(1000);
  return results.map((r) => ({
    id: r._id,
    student: r.student,
    exam: r.exam,
    score: r.score,
    totalMarks: r.totalMarks,
    percentage: r.percentage,
    correct: r.correct,
    wrong: r.wrong,
    unanswered: r.unanswered,
    passed: r.passed,
    timeTakenSeconds: r.timeTakenSeconds,
    submittedAt: r.submittedAt,
  }));
}

/** Summaries used by the teacher and admin charts. */
export function summarize(results) {
  const buckets = [
    { range: '0-20', count: 0 }, { range: '20-40', count: 0 }, { range: '40-60', count: 0 },
    { range: '60-80', count: 0 }, { range: '80-100', count: 0 },
  ];
  const perExam = new Map();
  let passed = 0, sum = 0;
  results.forEach((r) => {
    buckets[Math.min(4, Math.floor(r.percentage / 20))].count++;
    if (r.passed) passed++;
    sum += r.percentage;
    const key = r.exam?.title || 'Deleted exam';
    const e = perExam.get(key) || { name: key, attempts: 0, total: 0 };
    e.attempts++; e.total += r.percentage;
    perExam.set(key, e);
  });
  return {
    average: results.length ? Math.round((sum / results.length) * 10) / 10 : 0,
    passed, failed: results.length - passed,
    distribution: buckets,
    perExam: [...perExam.values()].map((e) => ({ name: e.name, attempts: e.attempts, average: Math.round((e.total / e.attempts) * 10) / 10 })).slice(0, 8),
  };
}
