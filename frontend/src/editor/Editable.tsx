import { createElement, useRef } from 'react';
import { useEditor } from './EditorContext';

type Props = {
  blockId: string; path: string; value?: string; tag?: keyof JSX.IntrinsicElements; className?: string;
};

/** Text that becomes click-to-edit (contentEditable, plain text) when the editor is in Edit mode. */
export function Editable({ blockId, path, value = '', tag = 'span', className }: Props) {
  const ed = useEditor();
  const ref = useRef<HTMLElement>(null);
  const editing = ed?.mode === 'edit';
  return createElement(tag, {
    ref, className, 'data-editable': editing ? '' : undefined,
    contentEditable: editing, suppressContentEditableWarning: true,
    onClick: editing ? (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); ed!.select(blockId); } : undefined,
    onBlur: editing ? () => { const t = ref.current?.innerText ?? ''; if (t !== value) ed!.setProp(blockId, path, t); } : undefined,
    onKeyDown: editing ? (e: React.KeyboardEvent) => { if (e.key === 'Enter' && tag !== 'p') { e.preventDefault(); (e.target as HTMLElement).blur(); } } : undefined,
  }, value);
}
