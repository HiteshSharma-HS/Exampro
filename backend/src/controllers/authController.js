import crypto from 'crypto';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signToken, publicUser } from '../utils/token.js';

// Public registration ALWAYS creates a student. Teachers/admins are created by an admin.
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, rollNumber, course, phone } = req.body;
  const user = await User.create({ name, email, password, rollNumber, course, phone, role: 'student' });
  res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) throw new AppError('Invalid email or password', 401);
  if (!user.isActive) throw new AppError('This account has been disabled. Contact an administrator.', 403);
  res.json({ token: signToken(user._id), user: publicUser(user) });
});

// JWTs are stateless; the client discards the token. Endpoint exists for a clean API contract.
export const logout = (req, res) => res.json({ message: 'Logged out' });

export const me = (req, res) => res.json({ user: publicUser(req.user) });

export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() });
  const response = { message: 'If that email is registered, a reset link has been generated.' };
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
    user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save({ validateBeforeSave: false });
    const base = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
    const resetUrl = `${base}/reset-password/${token}`;
    // Plug an email provider (Nodemailer/SendGrid) in here for production. Until then the link is logged.
    console.log(`Password reset link for ${user.email}: ${resetUrl}`);
    if (process.env.NODE_ENV !== 'production') response.resetUrl = resetUrl;
  }
  res.json(response);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const hash = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({ resetTokenHash: hash, resetTokenExpires: { $gt: new Date() } })
    .select('+resetTokenHash +resetTokenExpires +password');
  if (!user) throw new AppError('Reset link is invalid or has expired', 400);
  user.password = req.body.password;
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  await user.save();
  res.json({ message: 'Password updated. You can now sign in.' });
});
