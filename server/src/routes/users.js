import { Router } from 'express';
import { cleanAvatar } from '@mimori/shared/avatar.js';
import { publicUser } from '../models/User.js';
import { HttpError, asyncHandler } from '../utils/http.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.patch(
  '/me/avatar',
  requireAuth,
  asyncHandler(async (req, res) => {
    const avatar = cleanAvatar(req.body?.avatar);
    if (!avatar) throw new HttpError(400, 'That avatar has something unusual in it. Try again!');

    req.user.avatar = avatar;
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  })
);

export default router;