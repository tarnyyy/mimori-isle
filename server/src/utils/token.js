import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const signToken = (userId) =>
  jwt.sign({ sub: String(userId) }, env.JWT_SECRET, { expiresIn: '7d' });

// Returns the user id inside a valid token, or null
export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    return jwt.verify(token, env.JWT_SECRET).sub ?? null;
  } catch {
    return null;
  }
}