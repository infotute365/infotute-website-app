import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { fmtDate, PageTitle, StatusBadge } from '../ui';

export function DashboardScreen() {
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: () => api<any>('/api/admin/dashboard'), refetchInterval: 60_000 });
  if (isLoading) return <p>Loading…</p>;
  if (error) return <p role="alert" className="text-red-600">{(error as Error).message}</p>;
  const cards: [string, number, string][] = [
    ['Total pages', data.totalPages, '/admin/pages'], ['Published pages', data.published, '/admin/pages'], ['Draft pages', data.draft, '/admin/pages'],
    ['ERP modules', data.modules, '/admin/modules'], ['Demo enquiries', data.demos, '/admin/demo-requests'], ['Contact enquiries', data.contacts, '/admin/contact-requests'], ['Blog articles', data.blogs, '/admin/blogs'],
  ];
  return (
    <div>
      <PageTitle title="Dashboard" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([l, n, to]) => (
          <Link key={l} to={to} className="rounded-xl border bg-white p-5 hover:border-brand"><p className="text-3xl font-extrabold">{n}</p><p className="mt-1 text-sm text-slate-500">{l}</p></Link>
        ))}
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-white p-5">
          <h2 className="mb-3 font-semibold">Latest demo enquiries</h2>
          <ul className="divide-y text-sm">
            {data.latest.map((r: any) => <li key={r._id} className="flex items-center justify-between py-2"><span><span className="font-medium">{r.institutionName}</span><br /><span className="text-xs text-slate-500">{r.reference} · {fmtDate(r.createdAt)}</span></span><StatusBadge value={r.status} /></li>)}
            {!data.latest.length && <li className="py-3 text-slate-500">No enquiries yet.</li>}
          </ul>
        </section>
        <section className="rounded-xl border bg-white p-5">
          <h2 className="mb-3 font-semibold">Recent activity</h2>
          <ul className="divide-y text-sm">
            {data.activity.map((a: any) => <li key={a._id} className="py-2"><span className="font-medium">{a.user?.name || 'System'}</span> {a.action} <span className="text-slate-500">{a.entity}</span><br /><span className="text-xs text-slate-500">{fmtDate(a.createdAt)}</span></li>)}
            {!data.activity.length && <li className="py-3 text-slate-500">Nothing yet.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

export function LogsScreen() {
  const { data } = useQuery({ queryKey: ['admin', 'logs'], queryFn: () => api<any[]>('/api/admin/activity-logs') });
  return (
    <div>
      <PageTitle title="Activity Logs" />
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">When</th><th className="px-4 py-3">User</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Area</th><th className="px-4 py-3">Item</th></tr></thead>
          <tbody>{data?.map((a) => <tr key={a._id} className="border-b last:border-0"><td className="px-4 py-2 text-slate-500">{fmtDate(a.createdAt)}</td><td className="px-4 py-2">{a.user?.name || '—'}</td><td className="px-4 py-2">{a.action}</td><td className="px-4 py-2">{a.entity}</td><td className="px-4 py-2 font-mono text-xs">{a.entityId}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
