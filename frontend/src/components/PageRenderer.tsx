import { ReactNode } from 'react';
import { Block, BlockStyle } from '../lib/api';
import { BLOCKS } from '../blocks/registry';
import { Device, useEditor } from '../editor/EditorContext';

export const FONT_VARS: Record<string, string> = { heading: 'var(--font-heading)', body: 'var(--font-body)' };

/** Desktop style with tablet/mobile overrides layered on (mobile inherits tablet overrides). */
export function effectiveStyle(b: Block, device: Device): BlockStyle {
  const r = b.responsive || {};
  if (device === 'tablet') return { ...b.style, ...r.tablet };
  if (device === 'mobile') return { ...b.style, ...r.tablet, ...r.mobile };
  return { ...b.style };
}
const hiddenOn = (b: Block, d: Device) => (d === 'desktop' ? b.style?.hideDesktop : d === 'tablet' ? b.style?.hideTablet : b.style?.hideMobile);

function cssFor(s: BlockStyle): React.CSSProperties {
  return { background: s.bg, color: s.color, textAlign: s.align, paddingTop: s.py, paddingBottom: s.py, marginTop: s.my, marginBottom: s.my, fontFamily: s.font ? FONT_VARS[s.font] ?? s.font : undefined };
}

export function PageRenderer({ blocks }: { blocks: Block[] }) {
  const ed = useEditor();
  const device = ed?.device ?? 'desktop';
  const simulated = !!ed && ed.mode !== 'view'; // edit/preview/publish emulate the chosen device width in JS
  const editing = ed?.mode === 'edit';

  const render = (list?: Block[]): ReactNode =>
    (list || []).map((b) => {
      const def = BLOCKS[b.type];
      if (!def) return editing ? <div key={b.id} className="p-4 text-sm text-red-600">Unknown block type: {b.type}</div> : null;
      const hidden = !!hiddenOn(b, device);
      if (simulated && hidden && !editing) return null;
      // Real visitors get CSS media-query hiding; the editor emulates it so hidden blocks stay selectable.
      const hideAttrs = simulated ? {} : {
        'data-hide-desktop': b.style?.hideDesktop ? '1' : undefined,
        'data-hide-tablet': b.style?.hideTablet ? '1' : undefined,
        'data-hide-mobile': b.style?.hideMobile ? '1' : undefined,
      };
      return (
        <section key={b.id} data-block={b.type} data-block-id={b.id} data-selected={ed?.selectedId === b.id}
          {...hideAttrs}
          className={simulated && hidden ? 'opacity-40 outline-dashed outline-2 outline-slate-400' : undefined}
          style={cssFor(effectiveStyle(b, device))}
          onClick={editing ? (e) => { e.stopPropagation(); ed!.select(b.id); } : undefined}>
          {def.render(b, render)}
        </section>
      );
    });

  const width = simulated ? (device === 'mobile' ? 390 : device === 'tablet' ? 820 : undefined) : undefined;
  return (
    <div className={editing ? 'edit-on' : ''}>
      <div style={width ? { maxWidth: width, margin: '0 auto', boxShadow: '0 0 0 1px #e2e8f0' } : undefined}>
        {render(blocks)}
        {editing && blocks.length === 0 && (
          <div className="mx-auto my-24 max-w-md rounded-2xl border-2 border-dashed border-slate-300 p-10 text-center text-slate-500">
            <p className="font-heading text-2xl font-bold text-slate-700">This page is empty</p>
            <p className="mt-2">Open the <strong>Sections</strong> tab in the panel and choose <strong>Add block</strong> to start building.</p>
          </div>
        )}
      </div>
    </div>
  );
}
