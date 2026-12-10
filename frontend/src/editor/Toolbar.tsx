import { useEditor, Mode, Device } from './EditorContext';
import { BLOCKS } from '../blocks/registry';

const MODES: [Mode, string][] = [['view', 'Website View'], ['edit', 'Edit'], ['preview', 'Preview'], ['publish', 'Publish']];
const uid = () => Math.random().toString(36).slice(2, 10);

export function Toolbar() {
  const ed = useEditor();
  if (!ed) return null;
  const sel = ed.blocks.find((b) => b.id === ed.selectedId);
  const idx = sel ? ed.blocks.indexOf(sel) : -1;
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t bg-white/95 p-3 shadow-2xl backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 text-sm">
        <div className="flex overflow-hidden rounded-lg border">
          {MODES.map(([m, l]) => <button key={m} onClick={() => ed.setMode(m)} className={`px-3 py-1.5 ${ed.mode === m ? 'bg-brand text-white' : ''}`}>{l}</button>)}
        </div>
        <div className="flex overflow-hidden rounded-lg border">
          {(['desktop', 'tablet', 'mobile'] as Device[]).map((d) => <button key={d} onClick={() => ed.setDevice(d)} className={`px-3 py-1.5 capitalize ${ed.device === d ? 'bg-slate-800 text-white' : ''}`}>{d}</button>)}
        </div>

        {ed.mode === 'edit' && (
          <>
            <select className="rounded-lg border px-2 py-1.5" value="" onChange={(e) => { const d = BLOCKS[e.target.value]; if (d) { const nb = { id: uid(), ...d.defaults() }; ed.addBlock(nb, idx >= 0 ? idx + 1 : undefined); ed.select(nb.id); } }}>
              <option value="">+ Add block…</option>
              {Object.entries(BLOCKS).map(([k, d]) => <option key={k} value={k}>{d.label}</option>)}
            </select>
            {sel && (
              <>
                <button disabled={idx <= 0} onClick={() => ed.moveBlock(idx, idx - 1)} className="rounded border px-2 py-1 disabled:opacity-40">↑</button>
                <button disabled={idx < 0 || idx >= ed.blocks.length - 1} onClick={() => ed.moveBlock(idx, idx + 1)} className="rounded border px-2 py-1 disabled:opacity-40">↓</button>
                <button onClick={() => ed.duplicateBlock(sel.id)} className="rounded border px-2 py-1">Duplicate</button>
                <button onClick={() => { ed.removeBlock(sel.id); ed.select(null); }} className="rounded border px-2 py-1 text-red-600">Delete</button>
                <label className="flex items-center gap-1">BG <input type="color" value={sel.style?.bg?.startsWith('#') ? sel.style.bg : '#ffffff'} onChange={(e) => ed.setStyle(sel.id, { bg: e.target.value })} /></label>
                <label className="flex items-center gap-1">Pad <input type="range" min={0} max={160} value={sel.style?.py ?? 0} onChange={(e) => ed.setStyle(sel.id, { py: Number(e.target.value) })} /></label>
                <select value={sel.style?.align || 'left'} onChange={(e) => ed.setStyle(sel.id, { align: e.target.value as any })} className="rounded border px-1 py-1"><option>left</option><option>center</option><option>right</option></select>
              </>
            )}
          </>
        )}

        <div className="ml-auto flex items-center gap-2">
          {ed.dirty && <span className="text-amber-600">Unsaved changes</span>}
          <button disabled={!ed.dirty || ed.saving} onClick={ed.save} className="rounded-lg border px-3 py-1.5 disabled:opacity-40">Save draft</button>
          <button disabled={ed.saving} onClick={() => { if (confirm('Publish this page live?')) ed.publish(); }} className="rounded-lg bg-brand px-3 py-1.5 text-white disabled:opacity-40">Publish</button>
        </div>
      </div>
    </div>
  );
}
