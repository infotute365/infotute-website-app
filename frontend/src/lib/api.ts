export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const method = opts.method || 'GET';
  const headers: Record<string, string> = {};
  if (method !== 'GET') headers['X-Requested-With'] = 'infotute-admin'; // CSRF guard header expected by the API
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(opts.body); }
  const res = await fetch(path, { method, headers, body, credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || res.statusText), { status: res.status, issues: data.issues });
  return data as T;
}

export type BlockStyle = {
  bg?: string; color?: string; align?: 'left' | 'center' | 'right';
  py?: number; my?: number; font?: string;
  hideDesktop?: boolean; hideTablet?: boolean; hideMobile?: boolean;
};

export type Block = {
  id: string; type: string;
  props: Record<string, any>;
  style?: BlockStyle;
  responsive?: { tablet?: BlockStyle; mobile?: BlockStyle };
  children?: Block[];
};

export type PageMeta = { title: string; seo: { title?: string; description?: string; ogImage?: string; canonical?: string; noindex?: boolean } };
