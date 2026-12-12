import { ReactNode } from 'react';

// Schema-less editor for a block's `props`: renders the right control for each value it finds
// (text, long text, number, checkbox, image with library picker, nested objects, and lists with add/remove/reorder).

export type OnChange = (path: string, value: unknown) => void;
export type PickImage = (cb: (url: string, alt?: string) => void) => void;

const IMG_KEY = /^(image|img|icon|logo|photo|poster|banner|cover|thumbnail|src|url|avatar)$/i;
const LONG_KEY = /(text|lead|bold|description|intro|paragraph|message|body|answer|quote|html)/i;
const ARRAY_TEMPLATES: Record<string, unknown> = {
  items: { title: 'New item', text: '' }, cards: { title: 'New card', text: '', image: '', href: '/' },
  features: { icon: '', title: 'New feature' }, bars: { label: 'New bar', value: 80 }, logos: { url: '', alt: '' },
  paragraphs: '', images: '', screenshots: { url: '', alt: '' }, workflow: { title: '', description: '' },
};

const humanize = (k: string) => (/^\d+$/.test(k) ? `#${Number(k) + 1}` : k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').replace(/^./, (c) => c.toUpperCase()));
const isImage = (k: string, v: unknown) => typeof v === 'string' && IMG_KEY.test(k) && (v === '' || /^(\/|https?:\/\/|data:image)/.test(v));
const isLong = (k: string, v: string) => v.includes('\n') || v.length > 80 || LONG_KEY.test(k);
const input = 'w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-brand focus:outline-none';
const miniBtn = 'rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs leading-none hover:bg-slate-100 disabled:opacity-30';

const Label = ({ children }: { children: ReactNode }) => <span className="mb-1 block text-xs font-medium text-slate-600">{children}</span>;

function ImageField({ label, value, onChange, pick, onAlt }: { label: string; value: string; onChange: (v: string) => void; pick: PickImage; onAlt?: (alt: string) => void }) {
  const isPath = value && /^(\/|https?:\/\/|data:image)/.test(value);
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex items-start gap-2">
        {isPath && /\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(value) ? <img src={value} alt="" className="h-12 w-12 shrink-0 rounded border bg-white object-contain" /> : <div className="h-12 w-12 shrink-0 rounded border bg-slate-100" />}
        <div className="min-w-0 flex-1 space-y-1">
          <input className={input} value={value} placeholder="/uploads/… or https://…" onChange={(e) => onChange(e.target.value)} />
          <div className="flex gap-1">
            <button type="button" className={miniBtn} onClick={() => pick((url, alt) => { onChange(url); if (alt && onAlt) onAlt(alt); })}>Choose / upload…</button>
            {value && <button type="button" className={miniBtn} onClick={() => onChange('')}>Remove</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

function Scalar({ k, v, path, onChange, pick, onAlt }: { k: string; v: any; path: string; onChange: OnChange; pick: PickImage; onAlt?: (alt: string) => void }) {
  if (typeof v === 'boolean') return <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v} onChange={(e) => onChange(path, e.target.checked)} />{humanize(k)}</label>;
  if (typeof v === 'number') return <div><Label>{humanize(k)}</Label><input type="number" className={input} value={v} onChange={(e) => onChange(path, Number(e.target.value))} /></div>;
  if (typeof v !== 'string') return null;
  if (isImage(k, v)) return <ImageField label={humanize(k)} value={v} onChange={(x) => onChange(path, x)} pick={pick} onAlt={onAlt} />;
  if (k === 'html') return <div><Label>HTML (administrators only; runs in a sandboxed frame)</Label><textarea rows={8} className={`${input} font-mono text-xs`} value={v} onChange={(e) => onChange(path, e.target.value)} /></div>;
  return (
    <div><Label>{humanize(k)}</Label>
      {isLong(k, v) ? <textarea rows={Math.min(8, Math.max(3, Math.ceil(v.length / 40)))} className={input} value={v} onChange={(e) => onChange(path, e.target.value)} />
        : <input className={input} value={v} onChange={(e) => onChange(path, e.target.value)} />}
    </div>
  );
}

function summary(item: any, i: number): string {
  if (typeof item === 'string') return item.slice(0, 32) || `Item ${i + 1}`;
  for (const k of ['title', 'name', 'q', 'label', 'heading', 'text', 'alt', 'value']) if (typeof item?.[k] === 'string' && item[k]) return item[k].slice(0, 32);
  return `Item ${i + 1}`;
}

function ArrayField({ k, value, path, onChange, pick }: { k: string; value: any[]; path: string; onChange: OnChange; pick: PickImage }) {
  const set = (next: any[]) => onChange(path, next);
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= value.length) return; const n = [...value]; [n[i], n[j]] = [n[j], n[i]]; set(n); };
  const add = () => set([...value, value.length ? structuredClone(value[value.length - 1]) : structuredClone(ARRAY_TEMPLATES[k] ?? { title: 'New item', text: '' })]);
  const elemKey = k === 'images' ? 'image' : k;
  return (
    <div>
      <Label>{humanize(k)} <span className="text-slate-400">({value.length})</span></Label>
      <div className="space-y-2">
        {value.map((item, i) => (
          <details key={i} open={typeof item !== 'object'} className="rounded-lg border border-slate-200 bg-slate-50">
            <summary className="flex cursor-pointer list-none items-center gap-1 px-2 py-1.5 text-sm">
              <span className="min-w-0 flex-1 truncate font-medium">{summary(item, i)}</span>
              {[['↑', 'Move up', () => move(i, -1), i === 0], ['↓', 'Move down', () => move(i, 1), i === value.length - 1], ['⧉', 'Duplicate', () => { const n = [...value]; n.splice(i + 1, 0, structuredClone(item)); set(n); }, false], ['×', 'Remove', () => set(value.filter((_, j) => j !== i)), false]].map(([sym, label, fn, dis]: any) => (
                <button key={label} type="button" aria-label={`${label} item ${i + 1}`} disabled={dis} className={miniBtn}
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); fn(); }}>{sym}</button>
              ))}
            </summary>
            <div className="space-y-3 border-t border-slate-200 p-2">
              {item !== null && typeof item === 'object' ? <ObjectFields value={item} path={`${path}.${i}`} onChange={onChange} pick={pick} />
                : <Scalar k={elemKey} v={item} path={`${path}.${i}`} onChange={onChange} pick={pick} />}
            </div>
          </details>
        ))}
      </div>
      <button type="button" className={`${miniBtn} mt-2 px-2 py-1`} onClick={add}>+ Add {humanize(k).toLowerCase().replace(/s$/, '')}</button>
    </div>
  );
}

export function ObjectFields({ value, path, onChange, pick }: { value: Record<string, any>; path: string; onChange: OnChange; pick: PickImage }) {
  const join = (k: string) => (path ? `${path}.${k}` : k);
  return (
    <>
      {Object.entries(value).map(([k, v]) => {
        if (v === null || v === undefined) return null;
        if (Array.isArray(v)) return <ArrayField key={k} k={k} value={v} path={join(k)} onChange={onChange} pick={pick} />;
        if (typeof v === 'object') {
          return (
            <fieldset key={k} className="rounded-lg border border-slate-200 p-2">
              <legend className="px-1 text-xs font-semibold text-slate-500">{humanize(k)}</legend>
              <div className="space-y-3"><ObjectFields value={v} path={join(k)} onChange={onChange} pick={pick} /></div>
            </fieldset>
          );
        }
        // when an image sits beside an empty `alt`, picking from the library also fills the alt text
        const onAlt = IMG_KEY.test(k) && 'alt' in value && !value.alt ? (alt: string) => onChange(join('alt'), alt) : undefined;
        return <Scalar key={k} k={k} v={v} path={join(k)} onChange={onChange} pick={pick} onAlt={onAlt} />;
      })}
    </>
  );
}

export function PropEditor({ props, onChange, pick }: { props: Record<string, any>; onChange: OnChange; pick: PickImage }) {
  if (!Object.keys(props || {}).length) return <p className="text-sm text-slate-500">This block has no editable content.</p>;
  return <div className="space-y-3"><ObjectFields value={props} path="" onChange={onChange} pick={pick} /></div>;
}
