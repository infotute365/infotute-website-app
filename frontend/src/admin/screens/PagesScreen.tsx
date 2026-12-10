import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { btnDanger, btnGhost, btnPrimary, Field, fmtDate, inputCls, Modal, PageTitle, slugify, StatusBadge } from '../ui';

type PageRow = { _id: string; title: string; slug: string; status: string; publishAt?: string; updatedAt: string; seo?: any };

export function PagesScreen() {
  const qc = useQueryClient();
  const key = ['admin', 'pages'];
  const list = useQuery({ queryKey: key, queryFn: () => api<PageRow[]>('/api/admin/pages') });
  const inv = () => qc.invalidateQueries({ queryKey: key });
  const [creating, setCreating] = useState<{ title: string; slug: string } | null>(null);
  const [seo, setSeo] = useState<PageRow | null>(null);
  const [revs, setRevs] = useState<PageRow | null>(null);
  const [sched, setSched] = useState<{ page: PageRow; at: string } | null>(null);
  const [err, setErr] = useState('');

  const create = useMutation({ mutationFn: (v: any) => api('/api/admin/pages', { method: 'POST', body: v }), onSuccess: () => { inv(); setCreating(null); setErr(''); }, onError: (e: Error) => setErr(e.message) });
  const act = useMutation({ mutationFn: (v: { id: string; op: string; body?: any }) => api(`/api/admin/pages/${v.id}/${v.op}`, { method: 'POST', body: v.body }), onSuccess: () => { inv(); setSched(null); } });
  const del = useMutation({ mutationFn: (id: string) => api(`/api/admin/pages/${id}`, { method: 'DELETE' }), onSuccess: inv });
  const saveSeo = useMutation({ mutationFn: async (p: PageRow) => { const full = await api<any>(`/api/admin/pages/${p._id}`); return api(`/api/admin/pages/${p._id}/draft`, { method: 'PUT', body: { blocks: full.draftBlocks, seo: p.seo } }); }, onSuccess: () => { inv(); setSeo(null); } });

  return (
    <div>
      <PageTitle title="Pages" action={<button className={btnPrimary} onClick={() => { setErr(''); setCreating({ title: '', slug: '' }); }}>+ New page</button>} />
      <p className="mb-4 text-sm text-slate-500">Open a page on the live site while signed in to edit it visually. Changes stay in draft until you publish.</p>
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Title</th><th className="px-4 py-3">URL</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Updated</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
          <tbody>
            {list.data?.map((p) => (
              <tr key={p._id} className="border-b last:border-0">
                <td className="px-4 py-3 font-medium">{p.title}</td>
                <td className="px-4 py-3 font-mono text-xs">{p.slug === 'home' ? '/' : `/${p.slug}`}</td>
                <td className="px-4 py-3"><StatusBadge value={p.status} />{p.status === 'scheduled' && <span className="ml-2 text-xs text-slate-500">{fmtDate(p.publishAt)}</span>}</td>
                <td className="px-4 py-3 text-slate-500">{fmtDate(p.updatedAt)}</td>
                <td className="space-x-2 whitespace-nowrap px-4 py-3 text-right">
                  <Link className={btnGhost} to={p.slug === 'home' ? '/' : `/${p.slug}`}>Edit visually</Link>
                  <button className={btnGhost} onClick={() => setSeo(structuredClone(p))}>SEO</button>
                  {p.status === 'published' ? <button className={btnGhost} onClick={() => act.mutate({ id: p._id, op: 'unpublish' })}>Unpublish</button>
                    : <><button className={btnGhost} onClick={() => confirm('Publish the current draft?') && act.mutate({ id: p._id, op: 'publish' })}>Publish</button><button className={btnGhost} onClick={() => setSched({ page: p, at: '' })}>Schedule</button></>}
                  <button className={btnGhost} onClick={() => setRevs(p)}>History</button>
                  <button className={btnGhost} onClick={() => act.mutate({ id: p._id, op: 'duplicate' })}>Duplicate</button>
                  <button className={btnDanger} onClick={() => confirm(`Delete "${p.title}"?`) && del.mutate(p._id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {creating && (
        <Modal title="New page" onClose={() => setCreating(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); create.mutate(creating); }}>
            <Field label="Title"><input className={inputCls} value={creating.title} onChange={(e) => setCreating({ title: e.target.value, slug: slugify(e.target.value) })} required /></Field>
            <Field label="URL slug" help="Lowercase letters, numbers and hyphens; use / for nested paths."><input className={inputCls} value={creating.slug} onChange={(e) => setCreating({ ...creating, slug: e.target.value })} required pattern="[a-z0-9\-]+(/[a-z0-9\-]+)*" /></Field>
            {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
            <div className="flex justify-end"><button className={btnPrimary}>Create</button></div>
          </form>
        </Modal>
      )}

      {seo && (
        <Modal title={`SEO — ${seo.title}`} onClose={() => setSeo(null)}>
          <div className="space-y-4">
            <Field label="Meta title" help={`${(seo.seo?.title || '').length} characters (aim for under 60)`}><input className={inputCls} value={seo.seo?.title || ''} onChange={(e) => setSeo({ ...seo, seo: { ...seo.seo, title: e.target.value } })} /></Field>
            <Field label="Meta description" help={`${(seo.seo?.description || '').length} characters (aim for under 160)`}><textarea rows={3} className={inputCls} value={seo.seo?.description || ''} onChange={(e) => setSeo({ ...seo, seo: { ...seo.seo, description: e.target.value } })} /></Field>
            <Field label="Open Graph image URL"><input className={inputCls} value={seo.seo?.ogImage || ''} onChange={(e) => setSeo({ ...seo, seo: { ...seo.seo, ogImage: e.target.value } })} /></Field>
            <Field label="Canonical URL"><input className={inputCls} value={seo.seo?.canonical || ''} onChange={(e) => setSeo({ ...seo, seo: { ...seo.seo, canonical: e.target.value } })} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!seo.seo?.noindex} onChange={(e) => setSeo({ ...seo, seo: { ...seo.seo, noindex: e.target.checked } })} /> Hide from search engines (noindex, excluded from sitemap)</label>
            <p className="text-xs text-slate-500">SEO changes apply to the live page immediately; content changes still need publishing.</p>
            <div className="flex justify-end"><button className={btnPrimary} disabled={saveSeo.isPending} onClick={() => saveSeo.mutate(seo)}>Save SEO</button></div>
          </div>
        </Modal>
      )}

      {sched && (
        <Modal title={`Schedule — ${sched.page.title}`} onClose={() => setSched(null)}>
          <Field label="Publish at (your local time)"><input type="datetime-local" className={inputCls} value={sched.at} onChange={(e) => setSched({ ...sched, at: e.target.value })} /></Field>
          <div className="mt-4 flex justify-end"><button className={btnPrimary} disabled={!sched.at} onClick={() => act.mutate({ id: sched.page._id, op: 'publish', body: { publishAt: new Date(sched.at).toISOString() } })}>Schedule</button></div>
        </Modal>
      )}

      {revs && <Revisions page={revs} onClose={() => setRevs(null)} />}
    </div>
  );
}

function Revisions({ page, onClose }: { page: PageRow; onClose: () => void }) {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['admin', 'revisions', page._id], queryFn: () => api<any[]>(`/api/admin/pages/${page._id}/revisions`) });
  const restore = useMutation({ mutationFn: (id: string) => api(`/api/admin/pages/${page._id}/restore/${id}`, { method: 'POST' }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'pages'] }); onClose(); } });
  return (
    <Modal title={`Revision history — ${page.title}`} onClose={onClose}>
      <p className="mb-3 text-sm text-slate-500">A snapshot of the live page is saved each time you publish. Restoring loads it into the draft; publish to make it live.</p>
      <ul className="divide-y text-sm">
        {list.data?.map((r) => (
          <li key={r._id} className="flex items-center justify-between py-2"><span>{fmtDate(r.createdAt)} <span className="text-slate-500">· {r.by?.name || 'unknown'}</span></span>
            <button className={btnGhost} onClick={() => confirm('Replace the current draft with this version?') && restore.mutate(r._id)}>Restore to draft</button></li>
        ))}
        {list.data?.length === 0 && <li className="py-4 text-slate-500">No revisions yet.</li>}
      </ul>
    </Modal>
  );
}
