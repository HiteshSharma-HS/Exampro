import User from '../models/User.js';
import Exam from '../models/Exam.js';
import Result from '../models/Result.js';
import ContactMessage from '../models/ContactMessage.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { examStatus } from '../utils/examStatus.js';

export const stats = asyncHandler(async (req, res) => {
  const [students, teachers, exams, results, passed] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'teacher' }),
    Exam.countDocuments({ status: 'published' }),
    Result.countDocuments(),
    Result.countDocuments({ passed: true }),
  ]);
  if (!students && !teachers && !exams) {
    // Nothing real yet: clearly flagged sample values so the UI can label them
    return res.json({ demo: true, students: 12500, teachers: 480, exams: 3200, successRate: 94 });
  }
  res.json({ demo: false, students, teachers, exams, successRate: results ? Math.round((passed / results) * 100) : 0 });
});

export const upcomingExams = asyncHandler(async (req, res) => {
  const exams = await Exam.find({ status: 'published', endTime: { $gte: new Date() } })
    .select('title subject startTime endTime duration totalMarks')
    .sort('startTime')
    .limit(6);
  res.json({ exams: exams.map((e) => ({ id: e._id, title: e.title, subject: e.subject, startTime: e.startTime, endTime: e.endTime, duration: e.duration, totalMarks: e.totalMarks, status: examStatus(e) })) });
});

export const contact = asyncHandler(async (req, res) => {
  await ContactMessage.create({ name: req.body.name, email: req.body.email, message: req.body.message });
  res.status(201).json({ message: 'Thanks! Your message has been received.' });
});
