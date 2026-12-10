import { Router } from 'express';
import { Page, ErpModule, Blog, WebsiteSettings } from '../models.js';

export const seoRouter = Router();
const esc = (s) => String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));

async function base() {
  const s = await WebsiteSettings.findOne({ key: 'global' });
  return (s?.data?.siteUrl || process.env.SITE_URL || 'http://localhost').replace(/\/$/, '');
}

seoRouter.get('/sitemap.xml', async (_req, res) => {
  const site = await base();
  const [pages, modules, blogs] = await Promise.all([
    Page.find({ status: 'published', 'seo.noindex': { $ne: true } }).select('slug updatedAt').lean(),
    ErpModule.find({ published: true }).select('slug updatedAt').lean(),
    Blog.find({ status: 'published' }).select('slug updatedAt').lean(),
  ]);
  const urls = [
    ...pages.map((p) => [p.slug === 'home' ? '/' : `/${p.slug}`, p.updatedAt]),
    ...modules.map((m) => [`/solutions/${m.slug}`, m.updatedAt]),
    ...blogs.map((b) => [`/resources/${b.slug}`, b.updatedAt]),
  ];
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
    urls.map(([u, d]) => `<url><loc>${esc(site + u)}</loc><lastmod>${new Date(d).toISOString()}</lastmod></url>`).join('') + `</urlset>`);
});

seoRouter.get('/robots.txt', async (_req, res) => {
  const site = await base();
  res.type('text/plain').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${site}/sitemap.xml\n`);
});
