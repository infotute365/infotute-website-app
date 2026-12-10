import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { btnDanger, btnGhost, btnPrimary, Field, inputCls, Modal, PageTitle, slugify, StatusBadge } from '../ui';
import { MediaPicker } from './MediaScreen';

export type FieldDef = {
  key: string; label: string; help?: string;
  type?: 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'lines' | 'media' | 'json' | 'ref';
  options?: string[]; refEndpoint?: string; refLabel?: string;
};
export type Column = { key: string; label: string; badge?: boolean };
type Props = { title: string; endpoint: string; columns: Column[]; fields: FieldDef[]; defaults: Record<string, any>; slugFrom?: string; singular?: string };

const get = (o: any, k: string) => o?.[k];

function RefSelect({ f, value, onChange }: { f: FieldDef; value: any; onChange: (v: any) => void }) {
  const q = useQuery({ queryKey: ['admin', f.refEndpoint], queryFn: () => api<any[]>(`/api/admin/${f.refEndpoint}`) });
  const id = typeof value === 'object' ? value?._id : value;
  return (
    <select className={inputCls} value={id || ''} onChange={(e) => onChange(e.target.value || undefined)}>
      <option value="">— none —</option>
      {q.data?.map((r) => <option key={r._id} value={r._id}>{r[f.refLabel || 'name']}</option>)}
    </select>
  );
}

function FieldInput({ f, value, onChange }: { f: FieldDef; value: any; onChange: (v: any) => void }) {
  const [pick, setPick] = useState(false);
  const [jsonText, setJsonText] = useState(() => JSON.stringify(value ?? [], null, 2));
  const [jsonErr, setJsonErr] = useState('');
  switch (f.type) {
    case 'textarea': return <textarea rows={4} className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'number': return <input type="number" className={inputCls} value={value ?? 0} onChange={(e) => onChange(Number(e.target.value))} />;
    case 'checkbox': return <input type="checkbox" className="h-4 w-4" checked={!!value} onChange={(e) => onChange(e.target.checked)} />;
    case 'select': return <select className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>{f.options?.map((o) => <option key={o}>{o}</option>)}</select>;
    case 'ref': return <RefSelect f={f} value={value} onChange={onChange} />;
    case 'lines': return <textarea rows={4} className={inputCls} value={(value || []).join('\n')} onChange={(e) => onChange(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))} />;
    case 'media': return (
      <div className="flex gap-2">
        <input className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="https://… or choose from library" />
        <button type="button" className={btnGhost} onClick={() => setPick(true)}>Library</button>
        {pick && <MediaPicker onPick={(m) => onChange(m.url)} onClose={() => setPick(false)} />}
      </div>);
    case 'json': return (
      <>
        <textarea rows={8} className={`${inputCls} font-mono text-xs`} value={jsonText}
          onChange={(e) => { setJsonText(e.target.value); try { onChange(JSON.parse(e.target.value)); setJsonErr(''); } catch { setJsonErr('Invalid JSON — not applied yet'); } }} />
        {jsonErr && <span className="text-xs text-red-600">{jsonErr}</span>}
      </>);
    default: return <input className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  }
}

export function ResourceScreen({ title, endpoint, columns, fields, defaults, slugFrom, singular = 'item' }: Props) {
  const qc = useQueryClient();
  const key = ['admin', endpoint];
  const list = useQuery({ queryKey: key, queryFn: () => api<any[]>(`/api/admin/${endpoint}`) });
  const [editing, setEditing] = useState<any | null>(null);
  const [err, setErr] = useState('');
  const done = () => { qc.invalidateQueries({ queryKey: key }); setEditing(null); setErr(''); };
  const save = useMutation({
    mutationFn: (d: any) => (d._id ? api(`/api/admin/${endpoint}/${d._id}`, { method: 'PUT', body: d }) : api(`/api/admin/${endpoint}`, { method: 'POST', body: d })),
    onSuccess: done, onError: (e: Error) => setErr(e.message),
  });
  const dup = useMutation({ mutationFn: (id: string) => api(`/api/admin/${endpoint}/${id}/duplicate`, { method: 'POST' }), onSuccess: done });
  const del = useMutation({ mutationFn: (id: string) => api(`/api/admin/${endpoint}/${id}`, { method: 'DELETE' }), onSuccess: done });
  const togglePublish = useMutation({
    mutationFn: (d: any) => api(`/api/admin/${endpoint}/${d._id}`, { method: 'PUT', body: 'published' in d ? { ...d, published: !d.published } : { ...d, status: d.status === 'published' ? 'draft' : 'published' } }),
    onSuccess: done,
  });
  const set = (k: string, v: any) => setEditing((d: any) => {
    const next = { ...d, [k]: v };
    if (slugFrom && k === slugFrom && !d._id && (!d.slug || d.slug === slugify(d[slugFrom] || ''))) next.slug = slugify(String(v));
    return next;
  });

  return (
    <div>
      <PageTitle title={title} action={<button className={btnPrimary} onClick={() => { setErr(''); setEditing({ ...defaults }); }}>+ New {singular}</button>} />
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr>{columns.map((c) => <th key={c.key} className="px-4 py-3">{c.label}</th>)}<th className="px-4 py-3 text-right">Actions</th></tr></thead>
          <tbody>
            {list.data?.map((r) => (
              <tr key={r._id} className="border-b last:border-0">
                {columns.map((c) => <td key={c.key} className="px-4 py-3">{c.badge ? <StatusBadge value={get(r, c.key)} /> : String(typeof get(r, c.key) === 'object' ? get(r, c.key)?.name ?? '' : get(r, c.key) ?? '')}</td>)}
                <td className="space-x-2 whitespace-nowrap px-4 py-3 text-right">
                  {('published' in r || 'status' in r) && <button className={btnGhost} onClick={() => togglePublish.mutate(r)}>{(r.published ?? r.status === 'published') ? 'Unpublish' : 'Publish'}</button>}
                  <button className={btnGhost} onClick={() => { setErr(''); setEditing(r); }}>Edit</button>
                  <button className={btnGhost} onClick={() => dup.mutate(r._id)}>Duplicate</button>
                  <button className={btnDanger} onClick={() => confirm(`Delete this ${singular}?`) && del.mutate(r._id)}>Delete</button>
                </td>
              </tr>
            ))}
            {list.data?.length === 0 && <tr><td colSpan={columns.length + 1} className="px-4 py-8 text-center text-slate-500">Nothing here yet.</td></tr>}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal title={editing._id ? `Edit ${singular}` : `New ${singular}`} onClose={() => setEditing(null)} wide>
          <form onSubmit={(e) => { e.preventDefault(); save.mutate(editing); }} className="space-y-4">
            {fields.map((f) => <Field key={f.key} label={f.label} help={f.help}><FieldInput f={f} value={get(editing, f.key)} onChange={(v) => set(f.key, v)} /></Field>)}
            {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
            <div className="flex justify-end gap-2"><button type="button" className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save'}</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
