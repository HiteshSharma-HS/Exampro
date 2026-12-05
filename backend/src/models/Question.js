import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
    text: { type: String, required: [true, 'Question text is required'], trim: true, minlength: 5, maxlength: 1000 },
    options: {
      type: [String],
      validate: [(v) => Array.isArray(v) && v.length === 4 && v.every((o) => o && o.trim()), 'Provide exactly four non-empty options'],
    },
    // Never sent to students: excluded from queries unless explicitly selected
    correctIndex: { type: Number, required: [true, 'Correct option is required'], min: 0, max: 3, select: false },
    marks: { type: Number, default: 1, min: 0.5, max: 100 },
    explanation: { type: String, trim: true, maxlength: 600, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Question', questionSchema);
