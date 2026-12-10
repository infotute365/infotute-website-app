import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { User } from '../models.js';
import { signToken, requireAuth } from '../middleware.js';

export const authRouter = Router();
const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 10 });
const cookieOpts = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 8 * 3600_000 };

authRouter.post('/login', loginLimiter, async (req, res) => {
  const parsed = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid credentials' });
  const user = await User.findOne({ email: parsed.data.email.toLowerCase() });
  const ok = user && user.active && (await bcrypt.compare(parsed.data.password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
  user.lastLoginAt = new Date();
  await user.save();
  res.cookie('token', signToken(user), cookieOpts);
  res.json({ id: user._id, name: user.name, email: user.email, role: user.role });
});

authRouter.post('/logout', (_req, res) => { res.clearCookie('token'); res.json({ ok: true }); });
authRouter.get('/me', requireAuth, (req, res) => res.json(req.user));
