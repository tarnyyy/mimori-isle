import { Router } from 'express';
import bcrypt from 'bcryptjs';
import filter from 'leo-profanity';
import { z } from 'zod';
import { User, publicUser } from '../models/User.js';
import { signToken } from '../utils/token.js';
import { HttpError, asyncHandler, parse } from '../utils/http.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { authLimiter } from '../middleware/rateLimit.js';

const router = Router();

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Names need at least 3 characters.')
    .max(16, 'Names can be at most 16 characters.')
    .regex(/^[a-zA-Z0-9_]+$/, 'Use letters, numbers, and underscores only.'),
  email: z.string().trim().toLowerCase().email('That email looks a little off.'),
  password: z
    .string()
    .min(8, 'Password needs at least 8 characters.')
    .max(72, 'Password can be at most 72 characters.'), // bcrypt ignores anything longer
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your name or email.'),
  password: z.string().min(1, 'Enter your password.'),
});

router.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = parse(registerSchema, req.body);
    const usernameLower = data.username.toLowerCase();

    if (filter.check(data.username)) {
      throw new HttpError(400, 'Please pick a different name.');
    }

    const existing = await User.findOne({ $or: [{ usernameLower }, { email: data.email }] });
    if (existing) {
      throw new HttpError(
        409,
        existing.usernameLower === usernameLower
          ? 'That name is taken, try another!'
          : 'That email already has an account.'
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await User.create({
      username: data.username,
      usernameLower,
      email: data.email,
      passwordHash,
    });

    res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
  })
);

router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = parse(loginSchema, req.body);
    const identifier = data.identifier.toLowerCase();

    const user = await User.findOne({
      $or: [{ usernameLower: identifier }, { email: identifier }],
    });
    const ok = user && (await bcrypt.compare(data.password, user.passwordHash));

    // Same message for "no such user" and "wrong password", so nobody can probe for names
    if (!ok) throw new HttpError(401, "Hmm, that name or password doesn't match.");

    res.json({ token: signToken(user._id), user: publicUser(user) });
  })
);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;