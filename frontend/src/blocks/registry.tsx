import { ReactNode } from 'react';
import { Block } from '../lib/api';
import { Editable } from '../editor/Editable';
import { SafeLink } from '../components/SafeLink';
import { INFOTUTE_BLOCKS } from './infotute';

export type BlockDef = {
  label: string;
  /** true = can hold child blocks (the inspector offers "Add block inside") */
  container?: boolean;
  defaults: () => Omit<Block, 'id'>;
  render: (b: Block, renderChildren: (children?: Block[]) => ReactNode) => ReactNode;
};

const E = Editable;

export const BLOCKS: Record<string, BlockDef> = {
  ...INFOTUTE_BLOCKS,
  hero: {
    label: 'Hero Banner',
    defaults: () => ({ type: 'hero', props: { eyebrow: '', heading: 'Your headline', text: 'Supporting text', primaryCta: { label: 'Request a Demo', href: '/demo' }, secondaryCta: { label: 'Learn more', href: '/solutions' }, image: { url: '', alt: '', isMockup: true } }, style: { py: 80 } }),
    render: (b) => (
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 md:grid-cols-2">
        <div>
          {b.props.eyebrow && <E blockId={b.id} path="eyebrow" value={b.props.eyebrow} tag="p" className="mb-3 text-sm font-semibold uppercase tracking-wide text-brand" />}
          <E blockId={b.id} path="heading" value={b.props.heading} tag="h1" className="text-4xl font-extrabold leading-tight md:text-5xl" />
          <E blockId={b.id} path="text" value={b.props.text} tag="p" className="mt-4 text-lg text-slate-600" />
          <div className="mt-8 flex flex-wrap gap-3">
            <SafeLink href={b.props.primaryCta?.href} className="rounded-xl bg-brand px-6 py-3 font-semibold text-white shadow-lg shadow-brand/20"><E blockId={b.id} path="primaryCta.label" value={b.props.primaryCta?.label} /></SafeLink>
            <SafeLink href={b.props.secondaryCta?.href} className="rounded-xl border border-slate-300 px-6 py-3 font-semibold"><E blockId={b.id} path="secondaryCta.label" value={b.props.secondaryCta?.label} /></SafeLink>
          </div>
        </div>
        {b.props.image?.url && (
          <figure>
            <img src={b.props.image.url} alt={b.props.image.alt || ''} loading="eager" className="w-full rounded-xl2 shadow-2xl" />
            {b.props.image.isMockup && <figcaption className="mt-2 text-xs text-slate-400">Illustrative mockup</figcaption>}
          </figure>
        )}
      </div>
    ),
  },
  heading_text: {
    label: 'Heading and Text',
    defaults: () => ({ type: 'heading_text', props: { heading: 'Section heading', text: 'Write your content here.' }, style: { py: 56, align: 'left' } }),
    render: (b) => (
      <div className="mx-auto max-w-3xl px-6">
        <E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="text-3xl font-bold" />
        <E blockId={b.id} path="text" value={b.props.text} tag="p" className="mt-4 text-slate-600" />
      </div>
    ),
  },
  image_text: {
    label: 'Image and Text',
    defaults: () => ({ type: 'image_text', props: { heading: 'Heading', text: 'Text', image: { url: '', alt: '' }, imageSide: 'right' }, style: { py: 56 } }),
    render: (b) => (
      <div className={`mx-auto grid max-w-6xl items-center gap-10 px-6 md:grid-cols-2 ${b.props.imageSide === 'left' ? 'md:[&>*:first-child]:order-2' : ''}`}>
        <div><E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="text-3xl font-bold" /><E blockId={b.id} path="text" value={b.props.text} tag="p" className="mt-4 text-slate-600" /></div>
        {b.props.image?.url && <img src={b.props.image.url} alt={b.props.image.alt || ''} loading="lazy" className="w-full rounded-xl2" />}
      </div>
    ),
  },
  columns: {
    label: 'Columns (2/3, nestable)',
    container: true,
    defaults: () => ({ type: 'columns', props: { count: 2, gap: 24 }, style: { py: 40 }, children: [] }),
    render: (b, kids) => (
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${b.props.count || 2}, minmax(0,1fr))`, gap: b.props.gap }}>{kids(b.children)}</div>
      </div>
    ),
  },
  feature_cards: {
    label: 'Feature Cards',
    defaults: () => ({ type: 'feature_cards', props: { heading: 'Features', items: [{ title: 'Feature', text: 'Description' }] }, style: { py: 56, bg: '#f8fafc' } }),
    render: (b) => (
      <div className="mx-auto max-w-6xl px-6">
        <E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="text-center text-3xl font-bold" />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {(b.props.items || []).map((it: any, i: number) => (
            <div key={i} className="rounded-xl2 border border-slate-200 bg-white p-6 shadow-sm">
              <E blockId={b.id} path={`items.${i}.title`} value={it.title} tag="h3" className="text-lg font-semibold" />
              <E blockId={b.id} path={`items.${i}.text`} value={it.text} tag="p" className="mt-2 text-sm text-slate-600" />
            </div>
          ))}
        </div>
      </div>
    ),
  },
  cta_banner: {
    label: 'CTA Banner',
    defaults: () => ({ type: 'cta_banner', props: { heading: 'Ready to get started?', primaryCta: { label: 'Schedule a Demo', href: '/demo' }, secondaryCta: { label: 'Contact Us', href: '/contact' } }, style: { py: 64, bg: 'var(--brand-primary)', color: '#fff', align: 'center' } }),
    render: (b) => (
      <div className="mx-auto max-w-3xl px-6">
        <E blockId={b.id} path="heading" value={b.props.heading} tag="h2" className="text-3xl font-bold" />
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <SafeLink href={b.props.primaryCta?.href} className="rounded-xl bg-white px-6 py-3 font-semibold text-brand"><E blockId={b.id} path="primaryCta.label" value={b.props.primaryCta?.label} /></SafeLink>
          <SafeLink href={b.props.secondaryCta?.href} className="rounded-xl border border-white/60 px-6 py-3 font-semibold"><E blockId={b.id} path="secondaryCta.label" value={b.props.secondaryCta?.label} /></SafeLink>
        </div>
      </div>
    ),
  },
  custom_html: {
    label: 'Custom HTML (admins)',
    defaults: () => ({ type: 'custom_html', props: { html: '' }, style: {} }),
    // Server only persists raw HTML from super_admin/admin; rendered inside a sandboxed iframe so scripts cannot reach the site origin.
    render: (b) => <iframe title="custom" sandbox="allow-scripts" srcDoc={b.props.html} className="mx-auto h-96 w-full max-w-6xl border-0" />,
  },
  // Remaining catalogue blocks (icon_grid, product_screenshots, dashboard_preview, statistics, testimonials,
  // pricing_tables, faq, video, contact_form, logo_carousel, blog_grid, module_cards) register here the same way.
};
