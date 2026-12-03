import { User } from '../models/User.js';
import { verifyToken } from '../utils/token.js';

// Runs once for every connection attempt, before 'connection' fires
export async function socketAuth(socket, next) {
  const userId = verifyToken(socket.handshake.auth?.token);
  if (!userId) return next(new Error('AUTH_REQUIRED'));

  try {
    const user = await User.findById(userId);
    if (!user) return next(new Error('AUTH_REQUIRED'));
    if (!user.avatar) return next(new Error('NO_AVATAR'));

    socket.data.user = { id: user._id.toString(), username: user.username, avatar: user.avatar };
    next();
  } catch (err) {
    console.error(err);
    next(new Error('SERVER_ERROR'));
  }
}