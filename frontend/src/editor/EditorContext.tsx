import { createContext, useCallback, useContext, useMemo, useState, ReactNode } from 'react';
import { api, Block } from '../lib/api';

export type Mode = 'view' | 'edit' | 'preview' | 'publish';
export type Device = 'desktop' | 'tablet' | 'mobile';

type Ctx = {
  pageId?: string;
  blocks: Block[];
  mode: Mode; setMode: (m: Mode) => void;
  device: Device; setDevice: (d: Device) => void;
  selectedId: string | null; select: (id: string | null) => void;
  dirty: boolean; saving: boolean;
  setProp: (blockId: string, path: string, value: unknown) => void;
  setStyle: (blockId: string, patch: Record<string, unknown>) => void;
  addBlock: (block: Block, index?: number, parentId?: string) => void;
  removeBlock: (id: string) => void;
  duplicateBlock: (id: string) => void;
  moveBlock: (from: number, to: number) => void;
  save: () => Promise<void>;
  publish: (publishAt?: string) => Promise<void>;
};

const EditorCtx = createContext<Ctx | null>(null);
export const useEditor = () => useContext(EditorCtx);

const uid = () => Math.random().toString(36).slice(2, 10);
const cloneWithNewIds = (b: Block): Block => ({ ...structuredClone(b), id: uid(), children: b.children?.map(cloneWithNewIds) });

// immutable deep set: "primaryCta.label" -> props.primaryCta.label
function setPath(obj: any, path: string, value: unknown): any {
  const [head, ...rest] = path.split('.');
  const base: any = Array.isArray(obj) ? [...obj] : { ...obj }; // keep arrays as arrays (items.0.title)
  base[head] = rest.length ? setPath(obj?.[head] ?? {}, rest.join('.'), value) : value;
  return base;
}
const mapTree = (blocks: Block[], id: string, fn: (b: Block) => Block): Block[] =>
  blocks.map((b) => (b.id === id ? fn(b) : b.children?.length ? { ...b, children: mapTree(b.children, id, fn) } : b));
const removeTree = (blocks: Block[], id: string): Block[] =>
  blocks.filter((b) => b.id !== id).map((b) => (b.children?.length ? { ...b, children: removeTree(b.children, id) } : b));

export function EditorProvider({ pageId, initial, children }: { pageId?: string; initial: Block[]; children: ReactNode }) {
  const [blocks, setBlocks] = useState<Block[]>(initial);
  const [mode, setMode] = useState<Mode>('view');
  const [device, setDevice] = useState<Device>('desktop');
  const [selectedId, select] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const change = useCallback((fn: (b: Block[]) => Block[]) => { setBlocks(fn); setDirty(true); }, []);

  const value = useMemo<Ctx>(() => ({
    pageId, blocks, mode, setMode, device, setDevice, selectedId, select, dirty, saving,
    setProp: (id, path, v) => change((bs) => mapTree(bs, id, (b) => ({ ...b, props: setPath(b.props, path, v) }))),
    setStyle: (id, patch) => change((bs) => mapTree(bs, id, (b) => ({ ...b, style: { ...b.style, ...patch } }))),
    addBlock: (block, index, parentId) => change((bs) => {
      if (parentId) return mapTree(bs, parentId, (p) => ({ ...p, children: [...(p.children || []), block] }));
      const next = [...bs]; next.splice(index ?? next.length, 0, block); return next;
    }),
    removeBlock: (id) => change((bs) => removeTree(bs, id)),
    duplicateBlock: (id) => change((bs) => {
      const i = bs.findIndex((b) => b.id === id);
      if (i < 0) return bs; // nested duplicate handled via copy+add into parent in builder UI
      const next = [...bs]; next.splice(i + 1, 0, cloneWithNewIds(bs[i])); return next;
    }),
    moveBlock: (from, to) => change((bs) => { const n = [...bs]; const [m] = n.splice(from, 1); n.splice(to, 0, m); return n; }),
    save: async () => {
      if (!pageId) return;
      setSaving(true);
      try { await api(`/api/admin/pages/${pageId}/draft`, { method: 'PUT', body: { blocks } }); setDirty(false); }
      finally { setSaving(false); }
    },
    publish: async (publishAt) => {
      if (!pageId) return;
      setSaving(true);
      try {
        await api(`/api/admin/pages/${pageId}/draft`, { method: 'PUT', body: { blocks } });
        await api(`/api/admin/pages/${pageId}/publish`, { method: 'POST', body: { publishAt } });
        setDirty(false);
      } finally { setSaving(false); }
    },
  }), [pageId, blocks, mode, device, selectedId, dirty, saving, change]);

  return <EditorCtx.Provider value={value}>{children}</EditorCtx.Provider>;
}
