import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { authRouter } from './routes/auth.js';
import { publicRouter } from './routes/public.js';
import { adminRouter } from './routes/admin.js';
import { seoRouter } from './routes/seo.js';
import { connectDb } from './db.js';

const {
  PORT = 4000,
  CORS_ORIGIN = 'http://localhost:5173',
  UPLOAD_DIR = '/data/uploads',
} = process.env;

const app = express();
// Number of reverse proxies in front of the API (host nginx -> container nginx = 2). Needed for correct client IPs / rate limits.
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: CORS_ORIGIN.split(','), credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use(morgan('combined'));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 300 }));
app.use('/uploads', express.static(path.resolve(UPLOAD_DIR), { maxAge: '30d', immutable: true }));

app.get('/api/health', (_req, res) =>
  res.json({ ok: true, db: mongoose.connection.readyState === 1 }));

app.use('/api/auth', authRouter);
app.use('/api/public', publicRouter);
app.use('/api/admin', adminRouter);
app.use('/', seoRouter); // /sitemap.xml, /robots.txt

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.expose ? err.message : 'Internal server error' });
});

await connectDb();
app.listen(PORT, () => console.log(`Infotute API on :${PORT}`));
