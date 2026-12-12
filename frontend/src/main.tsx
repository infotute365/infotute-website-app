import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { api, Block } from './lib/api';
import { EditorProvider, useEditor } from './editor/EditorContext';
import { PageRenderer } from './components/PageRenderer';
import { Toolbar } from './editor/Toolbar';
import { SiteLayout, useSite } from './components/SiteLayout';
import { AdminApp } from './admin/AdminApp';
import './index.css';

const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1 } } });
const EDIT_ROLES = ['super_admin', 'admin', 'content_editor'];

function SiteTheme() {
  const { data } = useSite();
  const s = data?.settings;
  useEffect(() => {
    if (!s) return;
    const r = document.documentElement.style;
    if (s.brand?.primary) r.setProperty('--brand-primary', s.brand.primary);
    if (s.brand?.accent) r.setProperty('--brand-accent', s.brand.accent);
    if (s.fonts?.heading) r.setProperty('--font-heading', `'${String(s.fonts.heading).replace(/[^\w\s-]/g, '')}', system-ui, sans-serif`);
    if (s.fonts?.body) r.setProperty('--font-body', `'${String(s.fonts.body).replace(/[^\w\s-]/g, '')}', system-ui, sans-serif`);
  }, [s]);
  // Analytics only loads for the validated measurement-ID format, never from arbitrary CMS strings.
  const ga = s?.analytics?.gaId;
  useEffect(() => {
    if (!ga || !/^G-[A-Z0-9]{4,}$/.test(ga) || document.getElementById('ga-loader')) return;
    const a = document.createElement('script'); a.id = 'ga-loader'; a.async = true; a.src = `https://www.googletagmanager.com/gtag/js?id=${ga}`; document.head.appendChild(a);
    const w = window as any; w.dataLayer = w.dataLayer || []; w.gtag = function () { w.dataLayer.push(arguments); }; w.gtag('js', new Date()); w.gtag('config', ga);
  }, [ga]);
  const gsc = s?.analytics?.gscVerification;
  return gsc && /^[\w-]{10,}$/.test(gsc) ? <Helmet><meta name="google-site-verification" content={gsc} /></Helmet> : null;
}

function CreatePage({ slug }: { slug: string }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState(slug.split('/').pop()!.replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase()));
  const [err, setErr] = useState('');
  const create = useMutation({
    mutationFn: () => api('/api/admin/pages', { method: 'POST', body: { title, slug } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-page', slug] }); qc.invalidateQueries({ queryKey: ['admin-pages'] }); },
    onError: (e: any) => setErr(e.message || 'Could not create the page'),
  });
  return (
    <div className="mx-auto max-w-lg p-16 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-3 text-slate-600">There is no page at <code>/{slug}</code> yet. As an editor you can create it and build it with blocks.</p>
      <input aria-label="Page title" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-6 w-full rounded-lg border px-3 py-2" />
      {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
      <button disabled={create.isPending || !title.trim()} onClick={() => create.mutate()} className="mt-4 rounded-xl bg-brand px-6 py-3 font-semibold text-white disabled:opacity-50">Create this page</button>
    </div>
  );
}

function DynamicPage() {
  const { pathname } = useLocation();
  const qc = useQueryClient();
  const slug = pathname === '/' ? 'home' : pathname.replace(/^\/|\/$/g, '');
  const me = useQuery({ queryKey: ['me'], queryFn: () => api<any>('/api/auth/me'), retry: false });
  const isEditor = !!me.data && EDIT_ROLES.includes(me.data.role);
  const mine = useQuery({
    queryKey: ['admin-page', slug], enabled: isEditor,
    queryFn: async () => {
      const row = (await api<any[]>('/api/admin/pages')).find((p) => p.slug === slug);
      return row ? api<any>(`/api/admin/pages/${row._id}`) : null; // full document incl. draft blocks
    },
  });
  const pub = useQuery({ queryKey: ['page', slug], queryFn: () => api<any>(`/api/public/pages/${slug}`), retry: false });

  if (me.isLoading || (isEditor && mine.isLoading) || pub.isLoading) return <div className="p-10 text-slate-500">Loading…</div>;
  const draft = isEditor ? mine.data : null; // editors always see the draft, even for unpublished pages
  if (!draft && pub.isError) {
    return isEditor ? <CreatePage slug={slug} /> : <div className="mx-auto max-w-xl p-16 text-center"><h1 className="text-3xl font-bold">Page not found</h1></div>;
  }

  const blocks: Block[] = draft ? draft.draftBlocks : pub.data.blocks;
  const seo = (draft || pub.data)?.seo || {};
  const title = (draft || pub.data).title;
  // After a save, refresh both caches so reloads and visitors see the new content.
  const onSaved = () => { qc.invalidateQueries({ queryKey: ['page', slug] }); qc.invalidateQueries({ queryKey: ['admin-page', slug] }); };

  return (
    <EditorProvider key={`${slug}:${draft ? 'edit' : 'view'}`} pageId={draft?._id} initial={blocks} initialMeta={{ title, seo }} onSaved={onSaved}>
      <Helmet>
        <title>{seo.title || title}</title>
        {seo.description && <meta name="description" content={seo.description} />}
        {seo.canonical && <link rel="canonical" href={seo.canonical} />}
        {seo.noindex && <meta name="robots" content="noindex" />}
        <meta property="og:title" content={seo.title || title} />
        {seo.description && <meta property="og:description" content={seo.description} />}
        {seo.ogImage && <meta property="og:image" content={seo.ogImage} />}
      </Helmet>
      <PageBody canEdit={!!draft} />
    </EditorProvider>
  );
}

function PageBody({ canEdit }: { canEdit: boolean }) {
  const ed = useEditor()!;
  return (<><PageRenderer blocks={ed.blocks} />{canEdit && <><div className="h-24" /><Toolbar /></>}</>);
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HelmetProvider>
      <QueryClientProvider client={qc}>
        <BrowserRouter>
          <SiteTheme />
          <Routes>
            <Route path="/admin/*" element={<AdminApp />} />
            <Route element={<SiteLayout />}>
              <Route path="*" element={<DynamicPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </HelmetProvider>
  </React.StrictMode>,
);
