import jwt from 'jsonwebtoken';
import sanitizeHtml from 'sanitize-html';
import { User, PERMISSIONS, ActivityLog } from './models.js';

export const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.warn('WARNING: set JWT_SECRET (>=32 chars) in the environment');
}

export function signToken(user) {
  return jwt.sign({ sub: user._id, role: user.role }, JWT_SECRET || 'dev-only-insecure-secret', { expiresIn: '8h' });
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.token;
    if (!token) return res.status(401).json({ error: 'Not authenticated' });
    const payload = jwt.verify(token, JWT_SECRET || 'dev-only-insecure-secret');
    const user = await User.findById(payload.sub).select('-passwordHash');
    if (!user || !user.active) return res.status(401).json({ error: 'Not authenticated' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Not authenticated' });
  }
}

export const can = (resource) => (req, res, next) => {
  const perms = PERMISSIONS[req.user.role] || [];
  if (perms.includes('*') || perms.includes(resource)) return next();
  res.status(403).json({ error: 'Forbidden' });
};

// CSRF: cookie auth + state-changing requests must carry a custom header (blocked cross-site by CORS preflight).
export function csrfGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-Requested-With') !== 'infotute-admin') return res.status(403).json({ error: 'CSRF check failed' });
  next();
}

export const log = (req, action, entity, entityId, meta) =>
  ActivityLog.create({ user: req.user?._id, action, entity, entityId: String(entityId || ''), meta }).catch(() => {});

const SAFE = {
  allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'span']),
  allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt', 'width', 'height'], '*': ['class'] },
};
export const cleanHtml = (s) => sanitizeHtml(String(s ?? ''), SAFE);

// Plain text: strip every tag, then turn the entities sanitize-html adds back into characters so "A & B" stays "A & B".
// Safe because the frontend only renders these strings as React text nodes (never as HTML).
const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x27;': "'" };
export const cleanText = (s) => sanitizeHtml(String(s ?? ''), { allowedTags: [], allowedAttributes: {} }).replace(/&(amp|lt|gt|quot|#39|#x27);/g, (m) => ENT[m]);

// Block style/responsive values are CSS strings rendered through React's style prop; keep only known keys and plain values.
const STYLE_KEYS = ['bg', 'color', 'align', 'py', 'my', 'font', 'hideDesktop', 'hideTablet', 'hideMobile'];
const cleanStyle = (st) => {
  const out = {};
  for (const k of STYLE_KEYS) {
    const v = st?.[k];
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.max(0, Math.min(400, v));
    else if (typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'string' && v.length <= 80 && !/[;{}<>\\]|url\(|expression|@import/i.test(v)) out[k] = v;
  }
  return out;
};

// Recursively sanitise string props in blocks. Only the custom_html block (super_admin/admin) keeps raw HTML.
export function sanitizeBlocks(blocks = [], user) {
  const rawOk = ['super_admin', 'admin'].includes(user.role);
  const walk = (b) => {
    const out = { ...b };
    if (b.type === 'custom_html') {
      out.props = { ...b.props, html: rawOk ? String(b.props?.html ?? '') : '' };
    } else {
      out.props = JSON.parse(JSON.stringify(b.props || {}), (_k, v) => (typeof v === 'string' ? cleanText(v) : v));
    }
    out.style = cleanStyle(b.style);
    out.responsive = { tablet: cleanStyle(b.responsive?.tablet), mobile: cleanStyle(b.responsive?.mobile) };
    if (Array.isArray(b.children)) out.children = b.children.map(walk);
    return out;
  };
  return blocks.map(walk);
}
