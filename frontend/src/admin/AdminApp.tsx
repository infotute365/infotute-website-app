import { FormEvent, useState } from 'react';
import { Link, NavLink, Route, Routes, Navigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { api } from '../lib/api';
import { allowed, ROLE_LABELS } from './permissions';
import { btnPrimary, inputCls } from './ui';
import { DashboardScreen, LogsScreen } from './screens/DashboardScreen';
import { PagesScreen } from './screens/PagesScreen';
import { EnquiriesScreen } from './screens/Enquiries';
import { MediaScreen } from './screens/MediaScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { UsersScreen } from './screens/UsersScreen';
import { BlogCategoriesScreen, BlogScreen, CategoriesScreen, FeaturesScreen, ModulesScreen, PricingScreen, TestimonialsScreen } from './screens/resources';

const NAV: { to: string; label: string; res: string; el: (me: any) => JSX.Element; end?: boolean }[] = [
  { to: '', label: 'Dashboard', res: '*any', el: () => <DashboardScreen />, end: true },
  { to: 'pages', label: 'Pages', res: 'pages', el: () => <PagesScreen /> },
  { to: 'modules', label: 'ERP Modules', res: 'modules', el: () => <ModulesScreen /> },
  { to: 'features', label: 'Features', res: 'features', el: () => <FeaturesScreen /> },
  { to: 'categories', label: 'Institution Categories', res: 'categories', el: () => <CategoriesScreen /> },
  { to: 'pricing', label: 'Pricing & Plans', res: 'pricing', el: () => <PricingScreen /> },
  { to: 'blogs', label: 'Blog & Articles', res: 'blog', el: () => <BlogScreen /> },
  { to: 'blog-categories', label: 'Blog Categories', res: 'blog', el: () => <BlogCategoriesScreen /> },
  { to: 'testimonials', label: 'Testimonials', res: 'testimonials', el: () => <TestimonialsScreen /> },
  { to: 'media', label: 'Media Library', res: 'media', el: () => <MediaScreen /> },
  { to: 'demo-requests', label: 'Demo Enquiries', res: 'enquiries', el: () => <EnquiriesScreen kind="demo" /> },
  { to: 'contact-requests', label: 'Contact Enquiries', res: 'enquiries', el: () => <EnquiriesScreen kind="contact" /> },
  { to: 'settings', label: 'Settings & Menus', res: 'settings', el: () => <SettingsScreen /> },
  { to: 'users', label: 'Users & Roles', res: '*super', el: (me) => <UsersScreen meId={me._id} /> },
  { to: 'logs', label: 'Activity Logs', res: 'logs', el: () => <LogsScreen /> },
];
const visible = (role: string, res: string) => (res === '*any' ? true : res === '*super' ? role === 'super_admin' : allowed(role, res));

function Login() {
  const qc = useQueryClient();
  const [err, setErr] = useState('');
  const login = useMutation({
    mutationFn: (b: any) => api('/api/auth/login', { method: 'POST', body: b }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me'] }),
    onError: (e: any) => setErr(e.status === 429 ? 'Too many attempts. Try again in 15 minutes.' : 'Invalid email or password.'),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setErr(''); login.mutate(Object.fromEntries(new FormData(e.currentTarget))); };
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl2 border bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Admin sign in</h1>
        <label className="block text-sm font-medium">Email<input name="email" type="email" autoComplete="username" required className={`${inputCls} mt-1`} /></label>
        <label className="block text-sm font-medium">Password<input name="password" type="password" autoComplete="current-password" required className={`${inputCls} mt-1`} /></label>
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <button className={`${btnPrimary} w-full`} disabled={login.isPending}>{login.isPending ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}

export function AdminApp() {
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: () => api<any>('/api/auth/me'), retry: false });
  const logout = useMutation({ mutationFn: () => api('/api/auth/logout', { method: 'POST' }), onSuccess: () => qc.resetQueries() });
  if (me.isLoading) return <p className="p-10">Loading…</p>;
  if (!me.data) return <><Helmet><meta name="robots" content="noindex" /><title>Admin</title></Helmet><Login /></>;
  const role = me.data.role;
  const items = NAV.filter((n) => visible(role, n.res));
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Helmet><meta name="robots" content="noindex" /><title>Admin · Infotute</title></Helmet>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col overflow-y-auto border-r bg-white p-4 md:flex">
        <Link to="/admin" className="mb-4 font-heading text-lg font-extrabold">Infotute CMS</Link>
        <nav className="flex-1 space-y-0.5 text-sm">
          {items.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `block rounded-lg px-3 py-2 ${isActive ? 'bg-brand text-white' : 'hover:bg-slate-100'}`}>{n.label}</NavLink>)}
        </nav>
        <div className="mt-4 border-t pt-3 text-xs text-slate-500">
          <p className="font-medium text-slate-700">{me.data.name}</p><p>{ROLE_LABELS[role]}</p>
          <Link to="/" className="mt-2 block text-brand">View live site / edit visually →</Link>
          <button className="mt-2 text-red-600" onClick={() => logout.mutate()}>Sign out</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6">
        <Routes>
          {items.map((n) => <Route key={n.to} path={n.to || undefined} index={!n.to} element={n.el(me.data)} />)}
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  );
}
