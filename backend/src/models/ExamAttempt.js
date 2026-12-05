import mongoose from 'mongoose';

const paperItem = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    // order[i] = original option index shown at position i (server-side shuffle)
    order: { type: [Number], required: true },
    // Position (in shuffled order) the student picked, or null
    selected: { type: Number, default: null },
    marked: { type: Boolean, default: false },
  },
  { _id: false }
);

const attemptSchema = new mongoose.Schema(
  {
    exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startedAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true, index: true },
    status: { type: String, enum: ['in_progress', 'submitted'], default: 'in_progress', index: true },
    submittedAt: Date,
    paper: [paperItem],
  },
  { timestamps: true }
);

// One attempt per student per exam: blocks duplicate starts at the database level
attemptSchema.index({ exam: 1, student: 1 }, { unique: true });

export default mongoose.model('ExamAttempt', attemptSchema);
