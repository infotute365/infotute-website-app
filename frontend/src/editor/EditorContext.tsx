import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from 'react';
import { api, Block, BlockStyle, PageMeta } from '../lib/api';
import { addChild, duplicateTree, insertAfter, mapTree, moveSibling, removeTree, reorder, setPath } from './tree';

export type Mode = 'view' | 'edit' | 'preview' | 'publish';
export type Device = 'desktop' | 'tablet' | 'mobile';
export type PanelTab = 'content' | 'style' | 'sections' | 'page';

type Ctx = {
  pageId?: string;
  blocks: Block[];
  meta: PageMeta; setMeta: (patch: Partial<PageMeta>) => void;
  mode: Mode; setMode: (m: Mode) => void;
  device: Device; setDevice: (d: Device) => void;
  selectedId: string | null; select: (id: string | null) => void;
  panelOpen: boolean; setPanelOpen: (v: boolean) => void;
  panelTab: PanelTab; setPanelTab: (t: PanelTab) => void;
  dirty: boolean; saving: boolean; notice: string; error: string;
  setProp: (blockId: string, path: string, value: unknown) => void;
  /** Writes to desktop styles, or to the tablet/mobile override when `device` is given. Undefined values remove the key. */
  setStyle: (blockId: string, patch: Partial<BlockStyle>, device?: Device) => void;
  clearOverrides: (blockId: string, device: 'tablet' | 'mobile') => void;
  addBlock: (block: Block, opts?: { afterId?: string | null; parentId?: string }) => void;
  removeBlock: (id: string) => void;
  duplicateBlock: (id: string) => void;
  moveBlock: (id: string, delta: -1 | 1) => void;
  reorderTop: (from: number, to: number) => void;
  undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean;
  save: () => Promise<boolean>;
  publish: () => Promise<boolean>;
};

const EditorCtx = createContext<Ctx | null>(null);
export const useEditor = () => useContext(EditorCtx);

type History = { blocks: Block[]; past: Block[][]; future: Block[][] };
const strip = (s: BlockStyle): BlockStyle => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined && v !== '')) as BlockStyle;

type Props = { pageId?: string; initial: Block[]; initialMeta?: PageMeta; onSaved?: () => void; children: ReactNode };

export function EditorProvider({ pageId, initial, initialMeta, onSaved, children }: Props) {
  const [h, setH] = useState<History>({ blocks: initial, past: [], future: [] });
  const [meta, setMetaState] = useState<PageMeta>(initialMeta ?? { title: '', seo: {} });
  const [mode, setModeState] = useState<Mode>('view');
  const [device, setDevice] = useState<Device>('desktop');
  const [selectedId, setSelected] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [panelTab, setPanelTab] = useState<PanelTab>('sections');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const lastEdit = useRef({ key: '', t: 0 });
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>();

  const flash = useCallback((msg: string) => {
    setNotice(msg); clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 3500);
  }, []);

  // Updater stays pure (safe under StrictMode); coalescing is decided outside it.
  const change = useCallback((fn: (b: Block[]) => Block[], key?: string) => {
    const now = Date.now();
    const coalesce = !!key && lastEdit.current.key === key && now - lastEdit.current.t < 1000;
    lastEdit.current = { key: key || '', t: now };
    setH((prev) => {
      const next = fn(prev.blocks);
      if (next === prev.blocks) return prev;
      return { blocks: next, past: coalesce ? prev.past : [...prev.past.slice(-99), prev.blocks], future: [] };
    });
    setDirty(true); setError('');
  }, []);

  const undo = useCallback(() => { lastEdit.current = { key: '', t: 0 }; setH((p) => (p.past.length ? { blocks: p.past[p.past.length - 1], past: p.past.slice(0, -1), future: [p.blocks, ...p.future] } : p)); setDirty(true); }, []);
  const redo = useCallback(() => { lastEdit.current = { key: '', t: 0 }; setH((p) => (p.future.length ? { blocks: p.future[0], past: [...p.past, p.blocks], future: p.future.slice(1) } : p)); setDirty(true); }, []);

  const select = useCallback((id: string | null) => {
    setSelected(id);
    if (id) { setPanelOpen(true); setPanelTab((t) => (t === 'sections' || t === 'page' ? 'content' : t)); }
  }, []);
  const setMode = useCallback((m: Mode) => {
    setModeState(m);
    if (m !== 'edit') setSelected(null);
    if (m === 'view') setDevice('desktop');
  }, []);

  const save = useCallback(async () => {
    if (!pageId) return false;
    setSaving(true); setError('');
    try {
      await api(`/api/admin/pages/${pageId}/draft`, { method: 'PUT', body: { blocks: h.blocks, title: meta.title || undefined, seo: meta.seo } });
      setDirty(false); flash('Draft saved'); onSaved?.();
      return true;
    } catch (e: any) { setError(e.message || 'Save failed'); return false; }
    finally { setSaving(false); }
  }, [pageId, h.blocks, meta, flash, onSaved]);

  const publish = useCallback(async () => {
    if (!pageId) return false;
    if (!(await save())) return false;
    setSaving(true);
    try {
      await api(`/api/admin/pages/${pageId}/publish`, { method: 'POST', body: {} });
      flash('Published — the page is live'); onSaved?.();
      return true;
    } catch (e: any) { setError(e.message || 'Publish failed'); return false; }
    finally { setSaving(false); }
  }, [pageId, save, flash, onSaved]);

  // Warn before leaving with unsaved work; Ctrl/Cmd+S saves, Ctrl/Cmd+Z / Shift+Z undo/redo outside text fields.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const saveRef = useRef(save); saveRef.current = save;
  useEffect(() => {
    if (mode !== 'edit') return;
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const t = e.target as HTMLElement;
      const typing = t?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t?.tagName);
      const k = e.key.toLowerCase();
      if (k === 's') { e.preventDefault(); saveRef.current(); }
      else if (!typing && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if (!typing && k === 'y') { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, undo, redo]);

  const value = useMemo<Ctx>(() => ({
    pageId, blocks: h.blocks, meta, mode, setMode, device, setDevice, selectedId, select,
    panelOpen, setPanelOpen, panelTab, setPanelTab, dirty, saving, notice, error,
    setMeta: (patch) => { setMetaState((m) => ({ ...m, ...patch })); setDirty(true); },
    setProp: (id, path, v) => change((bs) => mapTree(bs, id, (b) => ({ ...b, props: setPath(b.props, path, v) })), `prop:${id}:${path}`),
    setStyle: (id, patch, dev) => change((bs) => mapTree(bs, id, (b) => {
      if (!dev || dev === 'desktop') return { ...b, style: strip({ ...b.style, ...patch }) };
      return { ...b, responsive: { ...b.responsive, [dev]: strip({ ...b.responsive?.[dev], ...patch }) } };
    }), `style:${id}:${dev || 'd'}:${Object.keys(patch).join(',')}`),
    clearOverrides: (id, dev) => change((bs) => mapTree(bs, id, (b) => ({ ...b, responsive: { ...b.responsive, [dev]: undefined } }))),
    addBlock: (block, opts = {}) => {
      change((bs) => (opts.parentId ? addChild(bs, opts.parentId, block) : insertAfter(bs, opts.afterId ?? null, block)));
      setSelected(block.id); setPanelOpen(true); setPanelTab('content');
    },
    removeBlock: (id) => { change((bs) => removeTree(bs, id)); setSelected((s) => (s === id ? null : s)); },
    duplicateBlock: (id) => {
      const r = duplicateTree(h.blocks, id); // computed from current state so the clone's id is known for selection
      if (!r.newId) return;
      change(() => r.blocks);
      setSelected(r.newId);
    },
    moveBlock: (id, delta) => change((bs) => moveSibling(bs, id, delta)),
    reorderTop: (from, to) => change((bs) => reorder(bs, from, to)),
    undo, redo, canUndo: h.past.length > 0, canRedo: h.future.length > 0, save, publish,
  }), [pageId, h, meta, mode, setMode, device, selectedId, select, panelOpen, panelTab, dirty, saving, notice, error, change, undo, redo, save, publish]);

  return <EditorCtx.Provider value={value}>{children}</EditorCtx.Provider>;
}
