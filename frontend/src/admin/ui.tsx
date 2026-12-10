import { ReactNode } from 'react';

export const inputCls = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20';
export const btnPrimary = 'rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-50';
export const btnGhost = 'rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50';
export const btnDanger = 'rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50';

export function Field({ label, help, children }: { label: string; help?: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      {children}
      {help && <span className="mt-1 block text-xs text-slate-500">{help}</span>}
    </label>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`my-8 w-full rounded-xl2 bg-white p-6 shadow-2xl ${wide ? 'max-w-3xl' : 'max-w-xl'}`}>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">{title}</h2><button onClick={onClose} aria-label="Close" className="text-2xl leading-none text-slate-400 hover:text-slate-700">×</button></div>
        {children}
      </div>
    </div>
  );
}

export function PageTitle({ title, action }: { title: string; action?: ReactNode }) {
  return <div className="mb-5 flex items-center justify-between"><h1 className="text-2xl font-bold">{title}</h1>{action}</div>;
}

export function StatusBadge({ value }: { value: string | boolean }) {
  const v = value === true ? 'published' : value === false ? 'draft' : value;
  const cls: Record<string, string> = { published: 'bg-green-100 text-green-800', draft: 'bg-slate-100 text-slate-700', scheduled: 'bg-amber-100 text-amber-800', new: 'bg-blue-100 text-blue-800', contacted: 'bg-amber-100 text-amber-800', qualified: 'bg-green-100 text-green-800', replied: 'bg-green-100 text-green-800', closed: 'bg-slate-200 text-slate-700' };
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${cls[v] || 'bg-slate-100'}`}>{v}</span>;
}

export const fmtDate = (d?: string) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
