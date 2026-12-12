import { useEffect, useMemo, useState } from 'react';
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Block } from '../lib/api';
import { BLOCKS } from '../blocks/registry';
import { MediaPicker } from '../admin/screens/MediaScreen';
import { PropEditor, PickImage } from './PropEditor';
import { StylePanel } from './StylePanel';
import { PanelTab, useEditor } from './EditorContext';
import { findBlock, topLevelOf, uid } from './tree';

const label = (b: Block) => {
  const t = BLOCKS[b.type]?.label || b.type;
  const p = b.props || {};
  const hint = [p.heading, p.title, p.text, p.lead].find((x) => typeof x === 'string' && x.trim());
  return { t, hint: hint ? String(hint).replace(/<[^>]+>/g, '').slice(0, 40) : '' };
};
const miniBtn = 'rounded border border-slate-300 bg-white px-2 py-1 text-xs hover:bg-slate-100 disabled:opacity-30';
const input = 'w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm';

function Row({ b, depth, sortable }: { b: Block; depth: number; sortable: boolean }) {
  const ed = useEditor()!;
  const s = useSortable({ id: b.id, disabled: !sortable });
  const { t, hint } = label(b);
  const sel = ed.selectedId === b.id;
  const hidden = b.style?.hideDesktop || b.style?.hideTablet || b.style?.hideMobile;
  return (
    <>
      <li ref={s.setNodeRef} style={{ transform: CSS.Transform.toString(s.transform), transition: s.transition, marginLeft: depth * 14 }}
        className={`flex items-center gap-1 rounded-lg border px-1 py-1 text-sm ${sel ? 'border-brand bg-brand/10' : 'border-slate-200 bg-white'}`}>
        {sortable ? <button type="button" aria-label={`Drag ${t}`} className="cursor-grab px-1 text-slate-400" {...s.attributes} {...s.listeners}>⠿</button> : <span className="w-5" />}
        <button type="button" className="min-w-0 flex-1 truncate text-left" onClick={() => { ed.select(b.id); document.querySelector(`[data-block-id="${b.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>
          <span className="font-medium">{t}</span>{hint && <span className="ml-1 text-slate-400">{hint}</span>}{hidden ? <span className="ml-1 text-xs text-amber-600">hidden</span> : null}
        </button>
        <button type="button" aria-label={`Move ${t} up`} className={miniBtn} onClick={() => ed.moveBlock(b.id, -1)}>↑</button>
        <button type="button" aria-label={`Move ${t} down`} className={miniBtn} onClick={() => ed.moveBlock(b.id, 1)}>↓</button>
      </li>
      {(b.children || []).map((c) => <Row key={c.id} b={c} depth={depth + 1} sortable={false} />)}
    </>
  );
}

function BlockPicker({ onAdd }: { onAdd: (type: string) => void }) {
  const [q, setQ] = useState('');
  const list = Object.entries(BLOCKS).filter(([k, d]) => (d.label + k).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <input className={input} placeholder="Search blocks…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search blocks" />
      <ul className="mt-2 grid max-h-64 grid-cols-2 gap-1.5 overflow-y-auto">
        {list.map(([k, d]) => <li key={k}><button type="button" className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-left text-xs hover:border-brand" onClick={() => onAdd(k)}>{d.label}</button></li>)}
        {!list.length && <li className="col-span-2 text-sm text-slate-500">No matching blocks.</li>}
      </ul>
    </div>
  );
}

function SectionsTab() {
  const ed = useEditor()!;
  const [adding, setAdding] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const ids = useMemo(() => ed.blocks.map((b) => b.id), [ed.blocks]);
  const onEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    ed.reorderTop(ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id)));
  };
  const addBlock = (type: string) => {
    const d = BLOCKS[type]; if (!d) return;
    ed.addBlock({ id: uid(), ...d.defaults() } as Block, { afterId: topLevelOf(ed.blocks, ed.selectedId) });
    setAdding(false);
  };
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">Drag ⠿ to reorder sections. Click one to edit it and jump to it on the page.</p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onEnd}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ul className="space-y-1.5">{ed.blocks.map((b) => <Row key={b.id} b={b} depth={0} sortable />)}</ul>
        </SortableContext>
      </DndContext>
      {!ed.blocks.length && <p className="text-sm text-slate-500">No blocks yet.</p>}
      {adding ? <div className="rounded-lg border bg-slate-50 p-2"><BlockPicker onAdd={addBlock} /><button type="button" className={`${miniBtn} mt-2`} onClick={() => setAdding(false)}>Cancel</button></div>
        : <button type="button" className="w-full rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white" onClick={() => setAdding(true)}>+ Add block{ed.selectedId ? ' after selected' : ''}</button>}
    </div>
  );
}

function ContentTab({ block, pick }: { block: Block; pick: PickImage }) {
  const ed = useEditor()!;
  const def = BLOCKS[block.type];
  const [adding, setAdding] = useState(false);
  const top = ed.blocks.findIndex((b) => b.id === block.id);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={miniBtn} onClick={() => ed.moveBlock(block.id, -1)}>↑ Up</button>
        <button type="button" className={miniBtn} onClick={() => ed.moveBlock(block.id, 1)}>↓ Down</button>
        <button type="button" className={miniBtn} onClick={() => ed.duplicateBlock(block.id)}>Duplicate</button>
        <button type="button" className={`${miniBtn} text-red-600`} onClick={() => { if (confirm('Delete this block?')) ed.removeBlock(block.id); }}>Delete</button>
        <button type="button" className={miniBtn} onClick={() => ed.select(null)}>Deselect</button>
      </div>
      <PropEditor key={block.id} props={block.props} pick={pick} onChange={(path, v) => ed.setProp(block.id, path, v)} />
      {def?.container && (
        <div className="rounded-lg border border-slate-200 p-2">
          <p className="mb-2 text-xs font-semibold text-slate-500">Inside this block ({block.children?.length || 0})</p>
          {adding ? <><BlockPicker onAdd={(t) => { const d = BLOCKS[t]; if (d) ed.addBlock({ id: uid(), ...d.defaults() } as Block, { parentId: block.id }); setAdding(false); }} /><button type="button" className={`${miniBtn} mt-2`} onClick={() => setAdding(false)}>Cancel</button></>
            : <button type="button" className={miniBtn} onClick={() => setAdding(true)}>+ Add block inside</button>}
        </div>
      )}
      {top < 0 && <p className="text-xs text-slate-400">Nested block</p>}
    </div>
  );
}

function PageTab() {
  const ed = useEditor()!;
  const [pickOg, setPickOg] = useState(false);
  const seo = ed.meta.seo || {};
  const set = (k: string, v: any) => ed.setMeta({ seo: { ...seo, [k]: v } });
  const f = (l: string, k: 'title' | 'description' | 'canonical', rows = 0) => (
    <div><label className="mb-1 block text-xs font-medium text-slate-600">{l}</label>
      {rows ? <textarea rows={rows} className={input} value={(seo as any)[k] || ''} onChange={(e) => set(k, e.target.value)} /> : <input className={input} value={(seo as any)[k] || ''} onChange={(e) => set(k, e.target.value)} />}</div>
  );
  return (
    <div className="space-y-3">
      <div><label className="mb-1 block text-xs font-medium text-slate-600">Page title</label><input className={input} value={ed.meta.title} onChange={(e) => ed.setMeta({ title: e.target.value })} /></div>
      <h3 className="pt-2 text-sm font-semibold">Search engines (SEO)</h3>
      {f('SEO title', 'title')}{f('Meta description', 'description', 3)}{f('Canonical URL', 'canonical')}
      <div><label className="mb-1 block text-xs font-medium text-slate-600">Social share image</label>
        <div className="flex gap-1"><input className={input} value={seo.ogImage || ''} onChange={(e) => set('ogImage', e.target.value)} /><button type="button" className={miniBtn} onClick={() => setPickOg(true)}>Choose…</button></div></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!seo.noindex} onChange={(e) => set('noindex', e.target.checked)} />Hide from search engines (noindex)</label>
      <p className="text-xs text-slate-500">Title and SEO are saved with <strong>Save draft</strong> and go live with <strong>Publish</strong>. Menus, logo and contact details live in <a className="text-brand underline" href="/admin/settings">Settings</a>.</p>
      {pickOg && <MediaPicker onPick={(m) => set('ogImage', m.url)} onClose={() => setPickOg(false)} />}
    </div>
  );
}

export function Inspector() {
  const ed = useEditor()!;
  const [picker, setPicker] = useState<null | ((url: string, alt?: string) => void)>(null);
  const open = ed.mode === 'edit' && ed.panelOpen;
  useEffect(() => {
    document.body.classList.toggle('editor-panel-open', open);
    return () => document.body.classList.remove('editor-panel-open');
  }, [open]);
  if (!open) return null;
  const block = findBlock(ed.blocks, ed.selectedId);
  const tabs: [PanelTab, string][] = [['content', 'Content'], ['style', 'Style'], ['sections', 'Sections'], ['page', 'Page']];
  const pick: PickImage = (cb) => setPicker(() => cb);
  return (
    <aside aria-label="Block editor" className="fixed bottom-[68px] right-0 top-0 z-[55] flex w-full flex-col border-l bg-white shadow-2xl sm:w-[360px]">
      <div className="flex items-center border-b">
        <div role="tablist" className="flex flex-1">
          {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={ed.panelTab === k} onClick={() => ed.setPanelTab(k)} className={`flex-1 px-2 py-3 text-sm font-medium ${ed.panelTab === k ? 'border-b-2 border-brand text-brand' : 'text-slate-500'}`}>{l}</button>)}
        </div>
        <button type="button" aria-label="Close panel" className="px-3 text-xl text-slate-400" onClick={() => ed.setPanelOpen(false)}>×</button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {(ed.panelTab === 'content' || ed.panelTab === 'style') && (block ? (
          <>
            <p className="mb-3 text-sm font-semibold">{BLOCKS[block.type]?.label || block.type}</p>
            {ed.panelTab === 'content' ? <ContentTab block={block} pick={pick} /> : <StylePanel block={block} />}
          </>
        ) : <p className="text-sm text-slate-500">Click a block on the page, or pick one from the <button type="button" className="text-brand underline" onClick={() => ed.setPanelTab('sections')}>Sections</button> tab, to edit it.</p>)}
        {ed.panelTab === 'sections' && <SectionsTab />}
        {ed.panelTab === 'page' && <PageTab />}
      </div>
      {picker && <MediaPicker onPick={(m) => picker(m.url, (m as any).alt)} onClose={() => setPicker(null)} />}
    </aside>
  );
}
