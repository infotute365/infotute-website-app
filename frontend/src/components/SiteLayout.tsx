import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { SafeLink } from './SafeLink';

type NavItem = { label: string; href: string; children?: NavItem[] };

export function useSite() {
  return useQuery({ queryKey: ['site'], queryFn: () => api<{ settings: any; menus: Record<string, NavItem[]> }>('/api/public/site') });
}

const SOCIALS: [string, string, string][] = [
  ['youtube', 'YT', '#c4161c'], ['facebook', 'f', '#3b5999'], ['twitter', 'X', '#55acee'], ['instagram', 'IG', '#e4405f'], ['linkedin', 'in', '#0a66c2'],
];

function DesktopNav({ items }: { items: NavItem[] }) {
  return (
    <nav className="hidden items-center gap-8 lg:flex" aria-label="Main">
      {items.map((i) => (
        <div key={i.label + i.href} className="group relative">
          <SafeLink href={i.href} className="block py-8 font-heading text-[22px] text-navy transition-colors hover:text-brand">{i.label}</SafeLink>
          {!!i.children?.length && (
            <ul className="invisible absolute left-0 top-full z-50 min-w-[220px] rounded-xl bg-white py-2 opacity-0 shadow-xl transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              {i.children.map((c) => <li key={c.href + c.label}><SafeLink href={c.href} className="block px-5 py-2.5 font-heading text-lg hover:bg-mint hover:text-brand">{c.label}</SafeLink></li>)}
            </ul>
          )}
        </div>
      ))}
    </nav>
  );
}

function MobileNav({ items, onClose }: { items: NavItem[]; onClose: () => void }) {
  return (
    <nav className="border-t bg-white px-6 py-4 lg:hidden" aria-label="Mobile" onClick={(e) => (e.target as HTMLElement).closest('a') && onClose()}>
      <ul className="space-y-1">
        {items.map((i) => (
          <li key={i.label + i.href}>
            <SafeLink href={i.href} className="block py-2 font-heading text-xl">{i.label}</SafeLink>
            {i.children?.map((c) => <SafeLink key={c.href + c.label} href={c.href} className="block py-1.5 pl-5 text-slate-600">{c.label}</SafeLink>)}
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteLayout() {
  const { data } = useSite();
  const [open, setOpen] = useState(false);
  const s = data?.settings || {};
  const header = data?.menus?.header || [];
  const footer = data?.menus?.footer || [];
  const c = s.contact || {};
  const apps = s.externalApps || {};
  const social = s.social || {};
  const year = new Date().getFullYear();

  return (
    <div className="flex min-h-screen flex-col">
      {s.announcement?.enabled && s.announcement.text && <div className="bg-navy px-4 py-2 text-center text-sm text-white">{s.announcement.text}</div>}
      <header className="sticky top-0 z-40 bg-white shadow-sm">
        <div className="mx-auto flex max-w-[1400px] items-center gap-8 px-6">
          <Link to="/" className="shrink-0 py-3"><img src={s.logo || '/theme/images/logo.png'} alt={s.siteName || 'Infotute'} className="h-12 md:h-14" /></Link>
          <div className="ml-auto flex items-center gap-8">
            <DesktopNav items={header} />
            <div className="hidden items-center gap-4 md:flex">
              {apps.erpLogin && <a href={apps.erpLogin} rel="noopener noreferrer" className="font-heading text-lg hover:text-brand">Login</a>}
              <Link to="/demo" className="rounded-full bg-accent px-6 py-3 font-heading text-lg font-medium text-navy transition hover:brightness-95">{s.headerBadge || 'Request a Demo'}</Link>
            </div>
            <button className="rounded-lg border p-2 lg:hidden" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              <span className="block h-0.5 w-6 bg-navy" /><span className="mt-1.5 block h-0.5 w-6 bg-navy" /><span className="mt-1.5 block h-0.5 w-6 bg-navy" />
            </button>
          </div>
        </div>
        {open && <MobileNav items={header} onClose={() => setOpen(false)} />}
      </header>

      <main className="flex-1"><Outlet /></main>

      <footer className="relative overflow-hidden border-t bg-white">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-6 pb-8 pt-14 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <img src={s.logo || '/theme/images/logo.png'} alt={s.siteName || 'Infotute'} className="h-14" />
            <ul className="mt-6 flex gap-3">
              {SOCIALS.filter(([k]) => social[k]).map(([k, label, color]) => (
                <li key={k}><a href={social[k]} target="_blank" rel="noopener noreferrer" aria-label={k} className="flex h-[50px] w-[50px] items-center justify-center rounded-full text-sm font-bold text-white" style={{ background: color }}>{label}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="mb-4 font-heading text-2xl font-bold">Contact Us</h4>
            {c.address && <p className="mb-3 leading-7">{c.address}</p>}
            {!!c.emails?.length && <div className="mb-3"><p className="text-sm">Email us</p>{c.emails.map((e: string) => <a key={e} className="block text-brand" href={`mailto:${e}`}>{e}</a>)}</div>}
            {(c.phone || c.mobile) && <div><p className="text-sm">Call us</p>{[c.phone, c.mobile].filter(Boolean).map((p: string) => <a key={p} className="block text-brand" href={`tel:${p.replace(/[^\d+]/g, '')}`}>{p}</a>)}</div>}
          </div>
          <div>
            <h4 className="mb-4 font-heading text-2xl font-bold">Quick Links</h4>
            <ul className="space-y-2">{header.map((i) => <li key={i.label + i.href}><SafeLink href={i.href} className="text-slate-600 hover:text-brand">{i.label}</SafeLink></li>)}</ul>
          </div>
          <div>
            <h4 className="mb-4 font-heading text-2xl font-bold">More</h4>
            <ul className="space-y-2">{footer.map((i) => <li key={i.label + i.href}><SafeLink href={i.href} className="text-slate-600 hover:text-brand">{i.label}</SafeLink></li>)}</ul>
          </div>
        </div>
        <div className="mx-auto max-w-[1200px] border-t px-6 py-5 text-center text-slate-600">{s.copyright || `Copyright ${s.siteName || 'Infotute'} ${year}, All Rights Reserved`}</div>
      </footer>
    </div>
  );
}
