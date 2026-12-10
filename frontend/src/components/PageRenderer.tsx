import { ReactNode } from 'react';
import { Block } from '../lib/api';
import { BLOCKS } from '../blocks/registry';
import { useEditor } from '../editor/EditorContext';

function styleFor(b: Block, device: string): React.CSSProperties {
  const s = { ...b.style, ...(device === 'tablet' ? b.responsive?.tablet : device === 'mobile' ? { ...b.responsive?.tablet, ...b.responsive?.mobile } : {}) };
  return { background: s.bg, color: s.color, textAlign: s.align, paddingTop: s.py, paddingBottom: s.py, marginTop: s.my, marginBottom: s.my, fontFamily: s.font };
}

export function PageRenderer({ blocks }: { blocks: Block[] }) {
  const ed = useEditor();
  const device = ed?.device ?? 'desktop';
  const render = (list?: Block[]): ReactNode =>
    (list || []).map((b) => {
      const def = BLOCKS[b.type];
      if (!def) return ed?.mode === 'edit' ? <div key={b.id} className="p-4 text-sm text-red-600">Unknown block: {b.type}</div> : null;
      return (
        <section key={b.id} data-block={b.type} data-selected={ed?.selectedId === b.id} style={styleFor(b, device)}
          onClick={ed?.mode === 'edit' ? (e) => { e.stopPropagation(); ed.select(b.id); } : undefined}>
          {def.render(b, render)}
        </section>
      );
    });
  const width = device === 'mobile' ? 390 : device === 'tablet' ? 820 : undefined;
  return (
    <div className={ed?.mode === 'edit' ? 'edit-on' : ''}>
      <div style={width ? { maxWidth: width, margin: '0 auto', boxShadow: '0 0 0 1px #e2e8f0' } : undefined}>{render(blocks)}</div>
    </div>
  );
}
