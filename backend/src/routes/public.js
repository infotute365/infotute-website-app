import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import crypto from 'crypto';
import {
  Page, ErpModule, Feature, InstitutionCategory, PricingPlan, Blog, BlogCategory,
  Testimonial, Menu, WebsiteSettings, DemoRequest, ContactRequest,
} from '../models.js';
import { cleanText } from '../middleware.js';

export const publicRouter = Router();
const formLimiter = rateLimit({ windowMs: 10 * 60_000, limit: 8, message: { error: 'Too many submissions, try later' } });

const liveFilter = () => ({
  $or: [{ status: 'published' }, { status: 'scheduled', publishAt: { $lte: new Date() } }],
});

// Global settings + menus in one call
publicRouter.get('/site', async (_req, res) => {
  const [settings, menus] = await Promise.all([WebsiteSettings.findOne({ key: 'global' }), Menu.find()]);
  res.json({ settings: settings?.data || {}, menus: Object.fromEntries(menus.map((m) => [m.key, m.items])) });
});

publicRouter.get('/pages/:slug', async (req, res) => {
  const slug = req.params.slug === 'home' ? 'home' : req.params.slug;
  const page = await Page.findOne({ slug, ...liveFilter() }).lean();
  if (!page) return res.status(404).json({ error: 'Not found' });
  res.json({ title: page.title, slug: page.slug, seo: page.seo, blocks: page.publishedBlocks });
});

publicRouter.get('/modules', async (_req, res) =>
  res.json(await ErpModule.find({ published: true }).sort('order').lean()));
publicRouter.get('/modules/:slug', async (req, res) => {
  const m = await ErpModule.findOne({ slug: req.params.slug, published: true }).populate('related', 'name slug summary icon').lean();
  m ? res.json(m) : res.status(404).json({ error: 'Not found' });
});
publicRouter.get('/features', async (_req, res) => res.json(await Feature.find({ published: true }).sort('order').lean()));
publicRouter.get('/categories', async (_req, res) => res.json(await InstitutionCategory.find({ published: true }).sort('order').lean()));
publicRouter.get('/pricing', async (_req, res) => res.json(await PricingPlan.find({ published: true }).sort('order').lean()));
publicRouter.get('/testimonials', async (_req, res) => res.json(await Testimonial.find({ published: true }).lean()));
publicRouter.get('/blog-categories', async (_req, res) => res.json(await BlogCategory.find().lean()));

publicRouter.get('/blogs', async (req, res) => {
  const { q, category, page = 1 } = req.query;
  const filter = { ...liveFilter() };
  if (category) filter.category = category;
  if (q) filter.$text = { $search: String(q).slice(0, 100) };
  const limit = 12;
  const items = await Blog.find(filter).select('-body').sort('-createdAt').skip((Number(page) - 1) * limit).limit(limit).populate('category', 'name slug').lean();
  res.json(items);
});
publicRouter.get('/blogs/:slug', async (req, res) => {
  const b = await Blog.findOne({ slug: req.params.slug, ...liveFilter() }).populate('category', 'name slug').lean();
  b ? res.json(b) : res.status(404).json({ error: 'Not found' });
});

// ---- Forms ----
async function notifyAdmin(subject, text) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, NOTIFY_EMAIL, MAIL_FROM } = process.env;
  if (!SMTP_HOST || !NOTIFY_EMAIL) return;
  const tx = nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT || 587), auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined });
  await tx.sendMail({ from: MAIL_FROM || SMTP_USER, to: NOTIFY_EMAIL, subject, text }).catch((e) => console.error('mail failed', e.message));
}
const ref = (prefix) => `${prefix}-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
const str = (max) => z.string().trim().max(max);
// Honeypot field "website" must be empty; real users never see it.
const honeypot = z.object({ website: z.string().max(0).optional() });

const demoSchema = honeypot.extend({
  institutionName: str(200).min(2), contactPerson: str(120).min(2), designation: str(120).optional(),
  email: z.string().email().max(200), mobile: z.string().regex(/^[+\d][\d\s-]{7,17}$/),
  institutionType: str(80).optional(), studentCount: str(40).optional(), currentSystem: str(200).optional(),
  modulesOfInterest: z.array(str(80)).max(30).default([]), message: str(2000).optional(),
});

publicRouter.post('/demo-requests', formLimiter, async (req, res) => {
  const parsed = demoSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please check the form', issues: parsed.error.flatten().fieldErrors });
  const { website, ...d } = parsed.data;
  const doc = await DemoRequest.create({ ...d, message: cleanText(d.message), reference: ref('DEMO'), ip: req.ip });
  notifyAdmin(`New demo request ${doc.reference}`, `${d.institutionName}\n${d.contactPerson} <${d.email}> ${d.mobile}\n\n${d.message || ''}`);
  res.status(201).json({ reference: doc.reference });
});

const contactSchema = honeypot.extend({
  name: str(120).min(2), email: z.string().email(), phone: str(30).optional(),
  subject: str(200).optional(), message: str(3000).min(5),
});
publicRouter.post('/contact-requests', formLimiter, async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please check the form', issues: parsed.error.flatten().fieldErrors });
  const { website, ...d } = parsed.data;
  const doc = await ContactRequest.create({ ...d, message: cleanText(d.message), reference: ref('MSG'), ip: req.ip });
  notifyAdmin(`New contact message ${doc.reference}`, `${d.name} <${d.email}>\n\n${d.message}`);
  res.status(201).json({ reference: doc.reference });
});
