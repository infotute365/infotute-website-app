import { Block, BlockStyle } from '../lib/api';
import { effectiveStyle } from '../components/PageRenderer';
import { useEditor } from './EditorContext';

const BG_SWATCHES = ['', '#ffffff', '#f6fbf8', '#e4f6ff', '#fff9ce', '#fef6d3', '#0c0d24', 'var(--brand-primary)', 'var(--brand-accent)'];
const TEXT_SWATCHES = ['', '#0c0d24', '#334155', '#ffffff', 'var(--brand-primary)'];
const input = 'w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm';
const btn = 'rounded border border-slate-300 bg-white px-2 py-1 text-xs hover:bg-slate-100';

function Colour({ label, value, swatches, onChange }: { label: string; value?: string; swatches: string[]; onChange: (v: string | undefined) => void }) {
  const hex = value && /^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff';
  return (
    <div>
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {swatches.map((s) => (
          <button key={s || 'none'} type="button" aria-label={s ? `${label} ${s}` : `No ${label.toLowerCase()}`} title={s || 'Default'}
            onClick={() => onChange(s || undefined)}
            className={`h-6 w-6 rounded-full border ${value === s || (!value && !s) ? 'ring-2 ring-brand ring-offset-1' : ''}`}
            style={{ background: s || 'repeating-conic-gradient(#e2e8f0 0 25%, #fff 0 50%) 50% / 8px 8px' }} />
        ))}
      </div>
      <div className="flex gap-2">
        <input type="color" aria-label={`${label} picker`} value={hex} onChange={(e) => onChange(e.target.value)} className="h-8 w-10 shrink-0 cursor-pointer rounded border" />
        <input className={input} placeholder="#hex, rgb() or var(--…)" value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)} />
      </div>
    </div>
  );
}

function Slider({ label, value, max, onChange }: { label: string; value?: number; max: number; onChange: (v: number | undefined) => void }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
        <span>{label}</span>
        <span>{value === undefined ? 'default' : `${value}px`} {value !== undefined && <button type="button" className="ml-1 text-brand underline" onClick={() => onChange(undefined)}>reset</button>}</span>
      </div>
      <input type="range" aria-label={label} min={0} max={max} step={4} value={value ?? 0} onChange={(e) => onChange(Number(e.target.value))} className="w-full" />
    </div>
  );
}

export function StylePanel({ block }: { block: Block }) {
  const ed = useEditor()!;
  const dev = ed.device;
  const eff: BlockStyle = effectiveStyle(block, dev);
  const set = (patch: Partial<BlockStyle>) => ed.setStyle(block.id, patch, dev);
  const hasOverride = dev !== 'desktop' && Object.keys(block.responsive?.[dev] || {}).length > 0;
  return (
    <div className="space-y-5">
      <div className={`rounded-lg px-3 py-2 text-xs ${dev === 'desktop' ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-800'}`}>
        {dev === 'desktop' ? 'Changes apply to all screens. Switch the device in the toolbar to set tablet or mobile overrides.'
          : <>Editing <strong>{dev}</strong> overrides — these values apply on {dev === 'tablet' ? 'tablet and smaller' : 'mobile'} screens only.{' '}
            {hasOverride && <button type="button" className="font-semibold underline" onClick={() => ed.clearOverrides(block.id, dev)}>Clear {dev} overrides</button>}</>}
      </div>

      <Colour label="Background colour" value={eff.bg} swatches={BG_SWATCHES} onChange={(v) => set({ bg: v })} />
      <Colour label="Text colour" value={eff.color} swatches={TEXT_SWATCHES} onChange={(v) => set({ color: v })} />

      <div>
        <span className="mb-1 block text-xs font-medium text-slate-600">Text alignment</span>
        <div className="flex gap-1">
          {(['left', 'center', 'right'] as const).map((a) => <button key={a} type="button" className={`${btn} capitalize ${eff.align === a ? 'border-brand bg-brand text-white' : ''}`} onClick={() => set({ align: a })}>{a}</button>)}
          <button type="button" className={btn} onClick={() => set({ align: undefined })}>Default</button>
        </div>
      </div>

      <div>
        <span className="mb-1 block text-xs font-medium text-slate-600">Typography</span>
        <select className={input} value={eff.font ?? ''} onChange={(e) => set({ font: e.target.value || undefined })}>
          <option value="">Block default</option>
          <option value="heading">Heading font (Glory)</option>
          <option value="body">Body font (Lato)</option>
        </select>
      </div>

      <Slider label="Padding top & bottom" value={eff.py} max={240} onChange={(v) => set({ py: v })} />
      <Slider label="Margin top & bottom" value={eff.my} max={160} onChange={(v) => set({ my: v })} />

      <fieldset className="rounded-lg border border-slate-200 p-3">
        <legend className="px-1 text-xs font-semibold text-slate-500">Hide this block on…</legend>
        {([['hideDesktop', 'Desktop'], ['hideTablet', 'Tablet'], ['hideMobile', 'Mobile']] as const).map(([k, l]) => (
          <label key={k} className="flex items-center gap-2 py-0.5 text-sm">
            <input type="checkbox" checked={!!block.style?.[k]} onChange={(e) => ed.setStyle(block.id, { [k]: e.target.checked || undefined })} />{l}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
