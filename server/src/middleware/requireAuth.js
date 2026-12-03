import { User } from '../models/User.js';
import { verifyToken } from '../utils/token.js';
import { HttpError, asyncHandler } from '../utils/http.js';

export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const userId = verifyToken(token);
  const user = userId ? await User.findById(userId) : null;

  if (!user) throw new HttpError(401, 'Please log in first.');
  req.user = user;
  next();
});