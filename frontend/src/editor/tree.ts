import type { Block } from '../lib/api';

// Pure, immutable helpers for the block tree. Nothing here touches React.

export const uid = () => Math.random().toString(36).slice(2, 10);

/** Immutable deep set by dotted path ("items.0.title"). Arrays stay arrays. */
export function setPath(obj: any, path: string, value: unknown): any {
  const [head, ...rest] = path.split('.');
  const base: any = Array.isArray(obj) ? [...obj] : { ...obj };
  const fallback = rest.length && /^\d+$/.test(rest[0]) ? [] : {};
  base[head] = rest.length ? setPath(obj?.[head] ?? fallback, rest.join('.'), value) : value;
  return base;
}

export const getPath = (obj: any, path: string) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), obj);

export function findBlock(blocks: Block[], id: string | null): Block | null {
  if (!id) return null;
  for (const b of blocks) {
    if (b.id === id) return b;
    const inner = b.children?.length ? findBlock(b.children, id) : null;
    if (inner) return inner;
  }
  return null;
}

export const mapTree = (blocks: Block[], id: string, fn: (b: Block) => Block): Block[] =>
  blocks.map((b) => (b.id === id ? fn(b) : b.children?.length ? { ...b, children: mapTree(b.children, id, fn) } : b));

export const removeTree = (blocks: Block[], id: string): Block[] =>
  blocks.filter((b) => b.id !== id).map((b) => (b.children?.length ? { ...b, children: removeTree(b.children, id) } : b));

export const cloneWithNewIds = (b: Block): Block => ({
  ...structuredClone(b), id: uid(), children: b.children?.map(cloneWithNewIds),
});

/** Insert a clone right after the original, at any depth. Returns the new tree and the clone's id. */
export function duplicateTree(blocks: Block[], id: string): { blocks: Block[]; newId: string | null } {
  const i = blocks.findIndex((b) => b.id === id);
  if (i >= 0) {
    const copy = cloneWithNewIds(blocks[i]);
    const next = [...blocks]; next.splice(i + 1, 0, copy);
    return { blocks: next, newId: copy.id };
  }
  let newId: string | null = null;
  const next = blocks.map((b) => {
    if (newId || !b.children?.length) return b;
    const r = duplicateTree(b.children, id);
    if (r.newId) { newId = r.newId; return { ...b, children: r.blocks }; }
    return b;
  });
  return { blocks: newId ? next : blocks, newId };
}

/** Move a block up/down among its siblings, at any depth. */
export function moveSibling(blocks: Block[], id: string, delta: -1 | 1): Block[] {
  const i = blocks.findIndex((b) => b.id === id);
  if (i >= 0) {
    const j = i + delta;
    if (j < 0 || j >= blocks.length) return blocks;
    const next = [...blocks]; [next[i], next[j]] = [next[j], next[i]];
    return next;
  }
  let changed = false;
  const next = blocks.map((b) => {
    if (changed || !b.children?.length) return b;
    const c = moveSibling(b.children, id, delta);
    if (c !== b.children) { changed = true; return { ...b, children: c }; }
    return b;
  });
  return changed ? next : blocks;
}

/** Insert after a given block (any depth), or append to the top level when afterId is null/unknown. */
export function insertAfter(blocks: Block[], afterId: string | null, block: Block): Block[] {
  if (afterId) {
    const i = blocks.findIndex((b) => b.id === afterId);
    if (i >= 0) { const next = [...blocks]; next.splice(i + 1, 0, block); return next; }
    let done = false;
    const next = blocks.map((b) => {
      if (done || !b.children?.length) return b;
      const c = insertAfter(b.children, afterId, block);
      if (c !== b.children) { done = true; return { ...b, children: c }; }
      return b;
    });
    if (done) return next;
  }
  return [...blocks, block];
}

export const addChild = (blocks: Block[], parentId: string, block: Block): Block[] =>
  mapTree(blocks, parentId, (p) => ({ ...p, children: [...(p.children || []), block] }));

export function reorder<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list]; const [m] = next.splice(from, 1); next.splice(to, 0, m);
  return next;
}

/** Id of the top-level block containing id (or id itself when top-level). */
export function topLevelOf(blocks: Block[], id: string | null): string | null {
  if (!id) return null;
  for (const b of blocks) if (b.id === id || findBlock(b.children || [], id)) return b.id;
  return null;
}
