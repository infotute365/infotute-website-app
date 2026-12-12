import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { z } from 'zod';
import {
  User, ROLES, Page, ContentRevision, ErpModule, Feature, InstitutionCategory, PricingPlan,
  Blog, BlogCategory, Testimonial, Media, DemoRequest, ContactRequest, Menu, WebsiteSettings, ActivityLog,
} from '../models.js';
import { requireAuth, can, csrfGuard, log, sanitizeBlocks, cleanHtml, cleanText } from '../middleware.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, csrfGuard);

const UPLOAD_DIR = process.env.UPLOAD_DIR || '/data/uploads';

// ---- Generic CRUD factory (list / get / create / update / duplicate / delete) ----
function crud(resource, Model, { sort = '-createdAt', unique } = {}) {
  const r = Router();
  r.use(can(resource));
  r.get('/', async (req, res) => res.json(await Model.find().sort(sort).limit(500).lean()));
  r.get('/:id', async (req, res) => {
    const d = await Model.findById(req.params.id).lean();
    d ? res.json(d) : res.status(404).json({ error: 'Not found' });
  });
  // Blog bodies are rendered as HTML on the public site, so strip unsafe markup on write.
  const scrub = (b) => (resource === 'blog' && typeof b.body === 'string' ? { ...b, body: cleanHtml(b.body) } : b);
  r.post('/', async (req, res) => {
    const d = await Model.create(scrub(req.body));
    log(req, 'create', resource, d._id);
    res.status(201).json(d);
  });
  r.put('/:id', async (req, res) => {
    const { _id, createdAt, updatedAt, ...raw } = req.body;
    const body = scrub(raw);
    const d = await Model.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true });
    if (!d) return res.status(404).json({ error: 'Not found' });
    log(req, 'update', resource, d._id);
    res.json(d);
  });
  r.post('/:id/duplicate', async (req, res) => {
    const src = await Model.findById(req.params.id).lean();
    if (!src) return res.status(404).json({ error: 'Not found' });
    const { _id, createdAt, updatedAt, ...rest } = src;
    if (unique) rest[unique] = `${rest[unique]}-copy-${crypto.randomBytes(2).toString('hex')}`;
    if ('published' in rest) rest.published = false;
    if ('status' in rest) rest.status = 'draft';
    const d = await Model.create(rest);
    log(req, 'duplicate', resource, d._id);
    res.status(201).json(d);
  });
  r.delete('/:id', async (req, res) => {
    await Model.findByIdAndDelete(req.params.id);
    log(req, 'delete', resource, req.params.id);
    res.json({ ok: true });
  });
  return r;
}

adminRouter.use('/modules', crud('modules', ErpModule, { sort: 'order', unique: 'slug' }));
adminRouter.use('/features', crud('features', Feature, { sort: 'order' }));
adminRouter.use('/categories', crud('categories', InstitutionCategory, { sort: 'order', unique: 'slug' }));
adminRouter.use('/pricing', crud('pricing', PricingPlan, { sort: 'order' }));
adminRouter.use('/blogs', crud('blog', Blog, { unique: 'slug' }));
adminRouter.use('/blog-categories', crud('blog', BlogCategory));
adminRouter.use('/testimonials', crud('testimonials', Testimonial));

// ---- Pages & builder workflow ----
const pages = Router();
pages.use(can('pages'));
pages.get('/', async (_req, res) => res.json(await Page.find().select('-draftBlocks -publishedBlocks').sort('-updatedAt').lean()));
pages.get('/:id', async (req, res) => {
  const p = await Page.findById(req.params.id).lean();
  p ? res.json(p) : res.status(404).json({ error: 'Not found' });
});
pages.post('/', async (req, res) => {
  const { title, slug, template } = z.object({ title: z.string().min(1), slug: z.string().regex(/^[a-z0-9-]+(\/[a-z0-9-]+)*$/), template: z.string().optional() }).parse(req.body);
  const p = await Page.create({ title, slug, template, updatedBy: req.user._id });
  log(req, 'create', 'pages', p._id);
  res.status(201).json(p);
});
// Save = update draft only (never touches live content)
pages.put('/:id/draft', async (req, res) => {
  const body = z.object({ blocks: z.array(z.any()), title: z.string().optional(), seo: z.any().optional() }).parse(req.body);
  const p = await Page.findById(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  p.draftBlocks = sanitizeBlocks(body.blocks, req.user);
  if (body.title) p.title = body.title;
  if (body.seo) {
    const t = (v, n) => (typeof v === 'string' ? cleanText(v).slice(0, n) : undefined);
    p.seo = { title: t(body.seo.title, 200), description: t(body.seo.description, 400), ogImage: t(body.seo.ogImage, 500), canonical: t(body.seo.canonical, 500), noindex: !!body.seo.noindex };
  }
  p.updatedBy = req.user._id;
  await p.save();
  log(req, 'save_draft', 'pages', p._id);
  res.json(p);
});
// Publish (or schedule) = snapshot revision, then copy draft -> live
pages.post('/:id/publish', async (req, res) => {
  const p = await Page.findById(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  await ContentRevision.create({ entity: 'page', entityId: p._id, snapshot: { title: p.title, blocks: p.publishedBlocks, seo: p.seo }, note: 'Before publish', by: req.user._id });
  p.publishedBlocks = p.draftBlocks;
  const at = req.body?.publishAt ? new Date(req.body.publishAt) : null;
  if (at && at > new Date()) { p.status = 'scheduled'; p.publishAt = at; } else { p.status = 'published'; p.publishAt = undefined; }
  await p.save();
  log(req, 'publish', 'pages', p._id);
  res.json(p);
});
pages.post('/:id/unpublish', async (req, res) => {
  const p = await Page.findByIdAndUpdate(req.params.id, { status: 'draft' }, { new: true });
  log(req, 'unpublish', 'pages', req.params.id);
  res.json(p);
});
pages.post('/:id/duplicate', async (req, res) => {
  const s = (await Page.findById(req.params.id).lean());
  if (!s) return res.status(404).json({ error: 'Not found' });
  const p = await Page.create({ title: `${s.title} (copy)`, slug: `${s.slug}-copy-${crypto.randomBytes(2).toString('hex')}`, draftBlocks: s.draftBlocks, seo: s.seo, template: s.template });
  res.status(201).json(p);
});
pages.get('/:id/revisions', async (req, res) =>
  res.json(await ContentRevision.find({ entity: 'page', entityId: req.params.id }).sort('-createdAt').limit(50).populate('by', 'name').lean()));
pages.post('/:id/restore/:revId', async (req, res) => {
  const rev = await ContentRevision.findById(req.params.revId);
  const p = await Page.findById(req.params.id);
  if (!rev || !p) return res.status(404).json({ error: 'Not found' });
  p.draftBlocks = rev.snapshot.blocks; // restored into draft; publish to go live
  await p.save();
  log(req, 'restore', 'pages', p._id, { rev: rev._id });
  res.json(p);
});
pages.delete('/:id', async (req, res) => {
  await Page.findByIdAndDelete(req.params.id);
  log(req, 'delete', 'pages', req.params.id);
  res.json({ ok: true });
});
adminRouter.use('/pages', pages);

// ---- Enquiries ----
const enq = (resource, Model) => {
  const r = Router();
  r.use(can('enquiries'));
  r.get('/', async (_req, res) => res.json(await Model.find().sort('-createdAt').limit(500).lean()));
  r.patch('/:id', async (req, res) => {
    const { status, notes } = req.body;
    res.json(await Model.findByIdAndUpdate(req.params.id, { ...(status && { status }), ...(notes !== undefined && { notes }) }, { new: true }));
  });
  r.delete('/:id', async (req, res) => { await Model.findByIdAndDelete(req.params.id); res.json({ ok: true }); });
  return r;
};
adminRouter.use('/demo-requests', enq('demo', DemoRequest));
adminRouter.use('/contact-requests', enq('contact', ContactRequest));

// ---- Menus & settings ----
adminRouter.get('/menus', can('menus'), async (_req, res) => res.json(await Menu.find().lean()));
adminRouter.put('/menus/:key', can('menus'), async (req, res) => {
  const m = await Menu.findOneAndUpdate({ key: req.params.key }, { items: req.body.items || [] }, { upsert: true, new: true });
  log(req, 'update', 'menus', req.params.key);
  res.json(m);
});
adminRouter.get('/settings', can('settings'), async (_req, res) => res.json((await WebsiteSettings.findOne({ key: 'global' }))?.data || {}));
adminRouter.put('/settings', can('settings'), async (req, res) => {
  const s = await WebsiteSettings.findOneAndUpdate({ key: 'global' }, { data: req.body }, { upsert: true, new: true });
  log(req, 'update', 'settings', 'global');
  res.json(s.data);
});

// ---- Media ----
const ALLOWED = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif', 'video/mp4': 'mp4', 'video/webm': 'webm' };
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 }, fileFilter: (_q, f, cb) => cb(ALLOWED[f.mimetype] ? null : new Error('Unsupported file type'), !!ALLOWED[f.mimetype]) });
adminRouter.get('/media', can('media'), async (_req, res) => res.json(await Media.find().sort('-createdAt').limit(500).lean()));
adminRouter.post('/media', can('media'), upload.single('file'), async (req, res) => {
  const f = req.file;
  if (!f) return res.status(400).json({ error: 'No file' });
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const id = crypto.randomBytes(8).toString('hex');
  const doc = { originalName: f.originalname.slice(0, 200), mime: f.mimetype, size: f.size, uploadedBy: req.user._id, variants: [] };
  if (f.mimetype.startsWith('image/')) {
    const img = sharp(f.buffer).rotate(); // strips EXIF orientation issues; content is re-encoded, so payload tricks are dropped
    const meta = await img.metadata();
    doc.width = meta.width; doc.height = meta.height;
    for (const w of [480, 960, 1600]) {
      if (meta.width && w > meta.width && w !== 480) continue;
      const name = `${id}-${w}.webp`;
      await img.clone().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(UPLOAD_DIR, name));
      doc.variants.push({ width: w, url: `/uploads/${name}`, format: 'webp' });
    }
    doc.filename = doc.variants.at(-1).url.split('/').pop();
    doc.url = doc.variants.at(-1).url;
  } else {
    doc.filename = `${id}.${ALLOWED[f.mimetype]}`;
    await fs.writeFile(path.join(UPLOAD_DIR, doc.filename), f.buffer);
    doc.url = `/uploads/${doc.filename}`;
  }
  const m = await Media.create(doc);
  log(req, 'upload', 'media', m._id);
  res.status(201).json(m);
});
adminRouter.patch('/media/:id', can('media'), async (req, res) =>
  res.json(await Media.findByIdAndUpdate(req.params.id, { alt: String(req.body.alt ?? '').slice(0, 300) }, { new: true })));
adminRouter.delete('/media/:id', can('media'), async (req, res) => {
  const m = await Media.findById(req.params.id);
  if (m) {
    for (const u of [m.url, ...m.variants.map((v) => v.url)]) await fs.rm(path.join(UPLOAD_DIR, path.basename(u)), { force: true });
    await m.deleteOne();
  }
  res.json({ ok: true });
});

// ---- Users (super admin only) ----
const users = Router();
users.use((req, res, next) => (req.user.role === 'super_admin' ? next() : res.status(403).json({ error: 'Forbidden' })));
users.get('/', async (_req, res) => res.json(await User.find().select('-passwordHash').lean()));
users.post('/', async (req, res) => {
  const b = z.object({ name: z.string().min(1), email: z.string().email(), password: z.string().min(12), role: z.enum(ROLES) }).parse(req.body);
  const u = await User.create({ name: b.name, email: b.email, role: b.role, passwordHash: await bcrypt.hash(b.password, 12) });
  log(req, 'create', 'users', u._id);
  res.status(201).json({ id: u._id, email: u.email, role: u.role });
});
users.patch('/:id', async (req, res) => {
  const b = z.object({ name: z.string().optional(), role: z.enum(ROLES).optional(), active: z.boolean().optional(), password: z.string().min(12).optional() }).parse(req.body);
  const upd = { ...b }; delete upd.password;
  if (b.password) upd.passwordHash = await bcrypt.hash(b.password, 12);
  const u = await User.findByIdAndUpdate(req.params.id, upd, { new: true }).select('-passwordHash');
  log(req, 'update', 'users', req.params.id);
  res.json(u);
});
adminRouter.use('/users', users);

// ---- Dashboard & logs ----
adminRouter.get('/dashboard', async (_req, res) => {
  const [totalPages, published, draft, modules, demos, contacts, blogs, activity, latest] = await Promise.all([
    Page.countDocuments(), Page.countDocuments({ status: 'published' }), Page.countDocuments({ status: 'draft' }),
    ErpModule.countDocuments(), DemoRequest.countDocuments(), ContactRequest.countDocuments(), Blog.countDocuments(),
    ActivityLog.find().sort('-createdAt').limit(10).populate('user', 'name').lean(),
    DemoRequest.find().sort('-createdAt').limit(5).lean(),
  ]);
  res.json({ totalPages, published, draft, modules, demos, contacts, blogs, activity, latest });
});
adminRouter.get('/activity-logs', can('logs'), async (_req, res) =>
  res.json(await ActivityLog.find().sort('-createdAt').limit(300).populate('user', 'name').lean()));
