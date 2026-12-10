import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { btnDanger, btnGhost, btnPrimary, Field, inputCls, PageTitle } from '../ui';
import { MediaPicker } from './MediaScreen';

const setIn = (o: any, path: string, v: unknown): any => {
  const [h, ...rest] = path.split('.');
  return { ...o, [h]: rest.length ? setIn(o?.[h] ?? {}, rest.join('.'), v) : v };
};
const getIn = (o: any, path: string) => path.split('.').reduce((a, k) => a?.[k], o);

type Def = { path: string; label: string; help?: string; kind?: 'text' | 'textarea' | 'color' | 'check' | 'emails' | 'media' };
const SECTIONS: { title: string; fields: Def[] }[] = [
  { title: 'Brand', fields: [
    { path: 'siteName', label: 'Site name' }, { path: 'siteUrl', label: 'Public site URL', help: 'Used in the sitemap, e.g. https://infotute.com' },
    { path: 'logo', label: 'Logo', kind: 'media' },
    { path: 'brand.primary', label: 'Primary colour', kind: 'color' }, { path: 'brand.accent', label: 'Accent colour', kind: 'color' },
    { path: 'fonts.heading', label: 'Heading font (Google Fonts name)' }, { path: 'fonts.body', label: 'Body font (Google Fonts name)' } ] },
  { title: 'Announcement bar', fields: [{ path: 'announcement.enabled', label: 'Show announcement bar', kind: 'check' }, { path: 'announcement.text', label: 'Text' }] },
  { title: 'Contact details', fields: [
    { path: 'contact.address', label: 'Address', kind: 'textarea' }, { path: 'contact.phone', label: 'Telephone' }, { path: 'contact.mobile', label: 'Mobile' },
    { path: 'contact.emails', label: 'Email addresses (one per line)', kind: 'emails' }, { path: 'contact.hours', label: 'Opening hours' },
    { path: 'contact.whatsapp', label: 'WhatsApp number', help: 'Digits with country code, e.g. 918822343762' },
    { path: 'contact.mapEmbed', label: 'Google Maps embed URL', help: 'Google Maps → Share → Embed a map → copy the src="…" URL (must start with https://www.google.com/maps/embed)' } ] },
  { title: 'Social links', fields: ['facebook', 'instagram', 'linkedin', 'x', 'youtube'].map((n) => ({ path: `social.${n}`, label: n[0].toUpperCase() + n.slice(1) })) },
  { title: 'Demo & contact page text', fields: [
    { path: 'demoPage.heading', label: 'Demo page heading' }, { path: 'demoPage.intro', label: 'Demo page intro', kind: 'textarea' },
    { path: 'contactPage.heading', label: 'Contact page heading' }, { path: 'contactPage.intro', label: 'Contact page intro', kind: 'textarea' } ] },
  { title: 'External application URLs', fields: [
    ['erpLogin', 'ERP login'], ['studentPortal', 'Student portal'], ['parentPortal', 'Parent portal'], ['teacherPortal', 'Teacher portal'],
    ['adminPortal', 'Institution administrator login'], ['support', 'Support portal'], ['docs', 'Documentation portal'], ['onboarding', 'Customer onboarding'],
  ].map(([k, l]) => ({ path: `externalApps.${k}`, label: l, help: k === 'erpLogin' ? 'Links only — the ERP itself is never modified from here.' : undefined })) },
  { title: 'Analytics', fields: [{ path: 'analytics.gaId', label: 'Google Analytics measurement ID', help: 'e.g. G-XXXXXXXXXX' }, { path: 'analytics.gscVerification', label: 'Search Console verification meta content' }] },
];

export function SettingsScreen() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'settings'], queryFn: () => api<any>('/api/admin/settings') });
  const [s, setS] = useState<any>(null);
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => { if (q.data && !s) setS(q.data); }, [q.data, s]);
  const save = useMutation({ mutationFn: () => api('/api/admin/settings', { method: 'PUT', body: s }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'settings'] }); qc.invalidateQueries({ queryKey: ['site'] }); } });
  if (!s) return <p>Loading…</p>;

  const input = (d: Def) => {
    const v = getIn(s, d.path);
    switch (d.kind) {
      case 'textarea': return <textarea rows={3} className={inputCls} value={v ?? ''} onChange={(e) => setS(setIn(s, d.path, e.target.value))} />;
      case 'color': return <div className="flex gap-2"><input type="color" value={/^#[0-9a-f]{6}$/i.test(v) ? v : '#000000'} onChange={(e) => setS(setIn(s, d.path, e.target.value))} /><input className={inputCls} value={v ?? ''} onChange={(e) => setS(setIn(s, d.path, e.target.value))} /></div>;
      case 'check': return <input type="checkbox" className="h-4 w-4" checked={!!v} onChange={(e) => setS(setIn(s, d.path, e.target.checked))} />;
      case 'emails': return <textarea rows={3} className={inputCls} value={(v || []).join('\n')} onChange={(e) => setS(setIn(s, d.path, e.target.value.split('\n').map((x) => x.trim()).filter(Boolean)))} />;
      case 'media': return <div className="flex gap-2"><input className={inputCls} value={v ?? ''} onChange={(e) => setS(setIn(s, d.path, e.target.value))} /><button type="button" className={btnGhost} onClick={() => setPick(d.path)}>Library</button></div>;
      default: return <input className={inputCls} value={v ?? ''} onChange={(e) => setS(setIn(s, d.path, e.target.value))} />;
    }
  };

  return (
    <div>
      <PageTitle title="Website Settings" action={<button className={btnPrimary} disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : save.isSuccess ? 'Saved ✓' : 'Save settings'}</button>} />
      {save.isError && <p role="alert" className="mb-3 text-sm text-red-600">{(save.error as Error).message}</p>}
      <div className="space-y-8">
        {SECTIONS.map((sec) => (
          <section key={sec.title} className="rounded-xl border bg-white p-5">
            <h2 className="mb-4 font-semibold">{sec.title}</h2>
            <div className="grid gap-4 md:grid-cols-2">{sec.fields.map((d) => <Field key={d.path} label={d.label} help={d.help}>{input(d)}</Field>)}</div>
          </section>
        ))}
        <MenusEditor />
      </div>
      {pick && <MediaPicker onPick={(m) => setS(setIn(s, pick, m.url))} onClose={() => setPick(null)} />}
    </div>
  );
}

type Item = { label: string; href: string };
function MenusEditor() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'menus'], queryFn: () => api<{ key: string; items: Item[] }[]>('/api/admin/menus') });
  const [menus, setMenus] = useState<Record<string, Item[]> | null>(null);
  useEffect(() => { if (q.data && !menus) setMenus(Object.fromEntries(['header', 'footer'].map((k) => [k, q.data!.find((m) => m.key === k)?.items || []]))); }, [q.data, menus]);
  const save = useMutation({ mutationFn: (key: string) => api(`/api/admin/menus/${key}`, { method: 'PUT', body: { items: menus![key] } }), onSuccess: () => qc.invalidateQueries({ queryKey: ['site'] }) });
  if (!menus) return null;
  const upd = (k: string, i: number, patch: Partial<Item>) => setMenus({ ...menus, [k]: menus[k].map((it, j) => (j === i ? { ...it, ...patch } : it)) });
  const move = (k: string, i: number, d: number) => { const a = [...menus[k]]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setMenus({ ...menus, [k]: a }); };
  return (
    <section className="rounded-xl border bg-white p-5">
      <h2 className="mb-4 font-semibold">Navigation menus</h2>
      <div className="grid gap-8 md:grid-cols-2">
        {Object.keys(menus).map((k) => (
          <div key={k}>
            <h3 className="mb-2 text-sm font-semibold capitalize">{k} menu</h3>
            <div className="space-y-2">
              {menus[k].map((it, i) => (
                <div key={i} className="flex gap-2">
                  <input aria-label="Label" className={inputCls} value={it.label} onChange={(e) => upd(k, i, { label: e.target.value })} />
                  <input aria-label="Link" className={inputCls} value={it.href} onChange={(e) => upd(k, i, { href: e.target.value })} />
                  <button className={btnGhost} aria-label="Move up" onClick={() => move(k, i, -1)}>↑</button><button className={btnGhost} aria-label="Move down" onClick={() => move(k, i, 1)}>↓</button>
                  <button className={btnDanger} aria-label="Remove" onClick={() => setMenus({ ...menus, [k]: menus[k].filter((_, j) => j !== i) })}>×</button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <button className={btnGhost} onClick={() => setMenus({ ...menus, [k]: [...menus[k], { label: '', href: '/' }] })}>+ Add link</button>
              <button className={btnPrimary} onClick={() => save.mutate(k)}>Save {k} menu</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
