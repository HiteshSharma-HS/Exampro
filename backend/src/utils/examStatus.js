export const examStatus = (exam, now = new Date()) =>
  now < exam.startTime ? 'upcoming' : now <= exam.endTime ? 'live' : 'ended';

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
