import { useEditor, Mode, Device } from './EditorContext';
import { Inspector } from './Inspector';

const MODES: [Mode, string][] = [['view', 'Website View'], ['edit', 'Edit'], ['preview', 'Preview'], ['publish', 'Publish']];
const seg = 'px-3 py-1.5';
const btn = 'rounded-lg border px-3 py-1.5 disabled:opacity-40';

export function Toolbar() {
  const ed = useEditor();
  if (!ed) return null;
  return (
    <>
      <Inspector />
      <div className="fixed inset-x-0 bottom-0 z-[60] border-t bg-white/95 p-3 shadow-2xl backdrop-blur">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <div className="flex overflow-hidden rounded-lg border">
            {MODES.map(([m, l]) => <button key={m} onClick={() => ed.setMode(m)} className={`${seg} ${ed.mode === m ? 'bg-brand text-white' : ''}`}>{l}</button>)}
          </div>
          <div className="flex overflow-hidden rounded-lg border" aria-label="Device preview">
            {(['desktop', 'tablet', 'mobile'] as Device[]).map((d) => <button key={d} onClick={() => ed.setDevice(d)} className={`${seg} capitalize ${ed.device === d ? 'bg-slate-800 text-white' : ''}`}>{d}</button>)}
          </div>
          {ed.mode === 'edit' && (
            <>
              <button className={btn} disabled={!ed.canUndo} onClick={ed.undo} title="Undo (Ctrl+Z)">↶ Undo</button>
              <button className={btn} disabled={!ed.canRedo} onClick={ed.redo} title="Redo (Ctrl+Shift+Z)">↷ Redo</button>
              <button className={btn} onClick={() => ed.setPanelOpen(!ed.panelOpen)}>{ed.panelOpen ? 'Hide panel' : 'Show panel'}</button>
            </>
          )}
          <div className="ml-auto flex items-center gap-2">
            {ed.error && <span role="alert" className="text-red-600">{ed.error}</span>}
            {!ed.error && ed.notice && <span role="status" className="text-green-700">{ed.notice}</span>}
            {!ed.error && !ed.notice && ed.dirty && <span className="text-amber-600">Unsaved changes</span>}
            <button disabled={!ed.dirty || ed.saving} onClick={() => ed.save()} className={btn}>Save draft</button>
            <button disabled={ed.saving} onClick={() => { if (confirm('Publish this page live?')) ed.publish(); }} className={`${btn} border-transparent bg-brand text-white`}>Publish</button>
          </div>
        </div>
      </div>
    </>
  );
}
