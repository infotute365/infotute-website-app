import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { btnDanger, btnGhost, fmtDate, inputCls, Modal, PageTitle, StatusBadge } from '../ui';

type Kind = 'demo' | 'contact';
const CFG = {
  demo: { title: 'Demo Enquiries', endpoint: 'demo-requests', statuses: ['new', 'contacted', 'qualified', 'closed'] },
  contact: { title: 'Contact Enquiries', endpoint: 'contact-requests', statuses: ['new', 'replied', 'closed'] },
};

const LABELS: Record<string, string> = {
  institutionName: 'Institution', contactPerson: 'Contact person', designation: 'Designation', email: 'Email', mobile: 'Mobile',
  institutionType: 'Institution type', studentCount: 'Students', currentSystem: 'Current system', modulesOfInterest: 'Modules of interest',
  name: 'Name', phone: 'Phone', subject: 'Subject', message: 'Message',
};

export function EnquiriesScreen({ kind }: { kind: Kind }) {
  const { title, endpoint, statuses } = CFG[kind];
  const qc = useQueryClient();
  const key = ['admin', endpoint];
  const list = useQuery({ queryKey: key, queryFn: () => api<any[]>(`/api/admin/${endpoint}`) });
  const [open, setOpen] = useState<any | null>(null);
  const [notes, setNotes] = useState('');
  const [filter, setFilter] = useState('all');
  const inv = () => qc.invalidateQueries({ queryKey: key });
  const patch = useMutation({ mutationFn: (v: { id: string; status?: string; notes?: string }) => api(`/api/admin/${endpoint}/${v.id}`, { method: 'PATCH', body: v }), onSuccess: (d: any) => { inv(); setOpen((o: any) => (o && o._id === d._id ? d : o)); } });
  const del = useMutation({ mutationFn: (id: string) => api(`/api/admin/${endpoint}/${id}`, { method: 'DELETE' }), onSuccess: () => { inv(); setOpen(null); } });

  const rows = (list.data || []).filter((r) => filter === 'all' || r.status === filter);
  const exportCsv = () => {
    const cols = ['reference', 'createdAt', 'status', ...Object.keys(LABELS).filter((k) => rows.some((r) => k in r))];
    const esc = (v: any) => `"${String(Array.isArray(v) ? v.join('; ') : v ?? '').replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`; // neutralise spreadsheet formulas
    const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `${endpoint}.csv`; a.click();
  };

  return (
    <div>
      <PageTitle title={title} action={<button className={btnGhost} onClick={exportCsv} disabled={!rows.length}>Export CSV</button>} />
      <div className="mb-4 flex gap-2 text-sm">
        {['all', ...statuses].map((s) => <button key={s} onClick={() => setFilter(s)} className={`rounded-full border px-3 py-1 capitalize ${filter === s ? 'bg-brand text-white' : ''}`}>{s}</button>)}
      </div>
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Reference</th><th className="px-4 py-3">{kind === 'demo' ? 'Institution' : 'Name'}</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Received</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r._id} onClick={() => { setOpen(r); setNotes(r.notes || ''); }} className="cursor-pointer border-b last:border-0 hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs">{r.reference}</td>
                <td className="px-4 py-3">{r.institutionName || r.name}</td><td className="px-4 py-3">{r.email}</td>
                <td className="px-4 py-3 text-slate-500">{fmtDate(r.createdAt)}</td><td className="px-4 py-3"><StatusBadge value={r.status} /></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No enquiries.</td></tr>}
          </tbody>
        </table>
      </div>

      {open && (
        <Modal title={`Enquiry ${open.reference}`} onClose={() => setOpen(null)} wide>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {Object.entries(LABELS).filter(([k]) => open[k] && (!Array.isArray(open[k]) || open[k].length)).map(([k, l]) => (
              <div key={k} className={k === 'message' ? 'sm:col-span-2' : ''}><dt className="text-xs uppercase text-slate-500">{l}</dt><dd className="whitespace-pre-wrap">{Array.isArray(open[k]) ? open[k].join(', ') : open[k]}</dd></div>
            ))}
            <div><dt className="text-xs uppercase text-slate-500">Received</dt><dd>{fmtDate(open.createdAt)}</dd></div>
          </dl>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">Status
              <select className={`${inputCls} mt-1`} value={open.status} onChange={(e) => patch.mutate({ id: open._id, status: e.target.value })}>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
            </label>
            {kind === 'demo' && <label className="text-sm font-medium sm:col-span-2">Internal notes
              <textarea className={`${inputCls} mt-1`} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (open.notes || '') && patch.mutate({ id: open._id, notes })} /></label>}
          </div>
          <div className="mt-5 flex justify-between">
            <a className={btnGhost} href={`mailto:${open.email}?subject=Re: ${open.reference}`}>Reply by email</a>
            <button className={btnDanger} onClick={() => confirm('Delete this enquiry permanently?') && del.mutate(open._id)}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
