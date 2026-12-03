import rateLimit from 'express-rate-limit';

// Slows down password guessing: 30 tries per 15 minutes per IP
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many tries. Take a little break and try again soon!' },
});