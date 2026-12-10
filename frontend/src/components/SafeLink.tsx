import { Link } from 'react-router-dom';
import { ReactNode } from 'react';
import { useEditor } from '../editor/EditorContext';

// Blocks javascript:/data: URLs that could arrive via CMS content.
const safe = (h?: string) => (h && /^(\/|https?:\/\/|mailto:|tel:|#)/i.test(h) ? h : '#');

export function SafeLink({ href, className, children }: { href?: string; className?: string; children: ReactNode }) {
  const ed = useEditor();
  const h = safe(href);
  const onClick = ed?.mode === 'edit' ? (e: React.MouseEvent) => e.preventDefault() : undefined;
  return h.startsWith('/') ? <Link to={h} className={className} onClick={onClick}>{children}</Link>
    : <a href={h} className={className} onClick={onClick} rel="noopener noreferrer">{children}</a>;
}
