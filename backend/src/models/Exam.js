import mongoose from 'mongoose';

const examSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Exam title is required'], trim: true, minlength: 3, maxlength: 120 },
    subject: { type: String, required: [true, 'Subject is required'], trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 600, default: '' },
    instructions: { type: String, trim: true, maxlength: 2000, default: '' },
    startTime: { type: Date, required: [true, 'Start time is required'] },
    endTime: { type: Date, required: [true, 'End time is required'] },
    duration: { type: Number, required: [true, 'Duration is required'], min: [1, 'Duration must be at least 1 minute'], max: 600 },
    passPercentage: { type: Number, default: 40, min: 0, max: 100 },
    // Fraction of a question's marks deducted for a wrong answer (0 = off, 0.25 = one quarter)
    negativeMarking: { type: Number, default: 0, min: 0, max: 1 },
    shuffleQuestions: { type: Boolean, default: true },
    shuffleOptions: { type: Boolean, default: true },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
    // Maintained automatically from the question bank
    totalMarks: { type: Number, default: 0 },
    questionCount: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);

examSchema.index({ status: 1, startTime: 1 });
examSchema.pre('validate', function (next) {
  if (this.startTime && this.endTime && this.endTime <= this.startTime) {
    return next(new Error('End time must be after start time'));
  }
  next();
});

export default mongoose.model('Exam', examSchema);
