import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { ROLE_LABELS } from '../permissions';
import { btnGhost, btnPrimary, Field, fmtDate, inputCls, Modal, PageTitle, StatusBadge } from '../ui';

export function UsersScreen({ meId }: { meId?: string }) {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['admin', 'users'], queryFn: () => api<any[]>('/api/admin/users') });
  const [form, setForm] = useState<any | null>(null);
  const [err, setErr] = useState('');
  const done = () => { qc.invalidateQueries({ queryKey: ['admin', 'users'] }); setForm(null); setErr(''); };
  const create = useMutation({ mutationFn: (v: any) => api('/api/admin/users', { method: 'POST', body: v }), onSuccess: done, onError: (e: any) => setErr(e.message) });
  const patch = useMutation({ mutationFn: (v: any) => api(`/api/admin/users/${v._id}`, { method: 'PATCH', body: { name: v.name, role: v.role, active: v.active, ...(v.password ? { password: v.password } : {}) } }), onSuccess: done, onError: (e: any) => setErr(e.message) });

  return (
    <div>
      <PageTitle title="Users & Roles" action={<button className={btnPrimary} onClick={() => { setErr(''); setForm({ name: '', email: '', password: '', role: 'content_editor', active: true }); }}>+ New user</button>} />
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Last login</th><th className="px-4 py-3">Status</th><th /></tr></thead>
          <tbody>
            {list.data?.map((u) => (
              <tr key={u._id} className="border-b last:border-0"><td className="px-4 py-3">{u.name}</td><td className="px-4 py-3">{u.email}</td><td className="px-4 py-3">{ROLE_LABELS[u.role]}</td>
                <td className="px-4 py-3 text-slate-500">{fmtDate(u.lastLoginAt)}</td><td className="px-4 py-3"><StatusBadge value={u.active ? 'published' : 'closed'} /></td>
                <td className="px-4 py-3 text-right"><button className={btnGhost} onClick={() => { setErr(''); setForm({ ...u, password: '' }); }}>Edit</button></td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {form && (
        <Modal title={form._id ? 'Edit user' : 'New user'} onClose={() => setForm(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); (form._id ? patch : create).mutate(form); }}>
            <Field label="Name"><input className={inputCls} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            {!form._id && <Field label="Email"><input type="email" className={inputCls} required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>}
            <Field label="Role"><select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{Object.entries(ROLE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            <Field label={form._id ? 'New password (leave blank to keep)' : 'Password'} help="At least 12 characters."><input type="password" autoComplete="new-password" minLength={form._id ? undefined : 12} className={inputCls} required={!form._id} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
            {form._id && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} disabled={form._id === meId} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Account active{form._id === meId && ' (you cannot deactivate yourself)'}</label>}
            {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
            <div className="flex justify-end"><button className={btnPrimary}>Save</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
