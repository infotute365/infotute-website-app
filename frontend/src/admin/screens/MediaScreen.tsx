import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { btnDanger, btnGhost, btnPrimary, inputCls, Modal, PageTitle } from '../ui';

type Media = { _id: string; url: string; originalName: string; mime: string; size: number; alt: string; width?: number; height?: number };

function useMedia() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['admin', 'media'], queryFn: () => api<Media[]>('/api/admin/media') });
  const inv = () => qc.invalidateQueries({ queryKey: ['admin', 'media'] });
  const upload = useMutation({ mutationFn: (file: File) => { const f = new FormData(); f.append('file', file); return api('/api/admin/media', { method: 'POST', form: f }); }, onSuccess: inv });
  const setAlt = useMutation({ mutationFn: (v: { id: string; alt: string }) => api(`/api/admin/media/${v.id}`, { method: 'PATCH', body: { alt: v.alt } }), onSuccess: inv });
  const del = useMutation({ mutationFn: (id: string) => api(`/api/admin/media/${id}`, { method: 'DELETE' }), onSuccess: inv });
  return { list, upload, setAlt, del };
}

const Thumb = ({ m }: { m: Media }) =>
  m.mime.startsWith('image/') ? <img src={m.url} alt={m.alt} loading="lazy" className="h-32 w-full object-cover" /> : <div className="flex h-32 items-center justify-center bg-slate-100 text-xs text-slate-500">{m.mime}</div>;

export function MediaScreen() {
  const { list, upload, setAlt, del } = useMedia();
  const fileRef = useRef<HTMLInputElement>(null);
  const [alts, setAlts] = useState<Record<string, string>>({});

  return (
    <div>
      <PageTitle title="Media Library" action={
        <>
          <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" className="hidden"
            onChange={async (e) => { for (const f of Array.from(e.target.files || [])) await upload.mutateAsync(f).catch(() => {}); e.target.value = ''; }} />
          <button className={btnPrimary} disabled={upload.isPending} onClick={() => fileRef.current?.click()}>{upload.isPending ? 'Uploading…' : 'Upload files'}</button>
        </>} />
      {upload.isError && <p role="alert" className="mb-3 text-sm text-red-600">{(upload.error as Error).message}</p>}
      <p className="mb-4 text-sm text-slate-500">Images are converted to WebP in several sizes automatically. Add alt text for accessibility and SEO.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {list.data?.map((m) => (
          <div key={m._id} className="overflow-hidden rounded-xl border bg-white">
            <Thumb m={m} />
            <div className="space-y-2 p-3 text-xs">
              <p className="truncate font-medium" title={m.originalName}>{m.originalName}</p>
              <p className="text-slate-500">{(m.size / 1024).toFixed(0)} KB{m.width ? ` · ${m.width}×${m.height}` : ''}</p>
              <input className={inputCls} placeholder="Alt text" value={alts[m._id] ?? m.alt} onChange={(e) => setAlts({ ...alts, [m._id]: e.target.value })}
                onBlur={() => alts[m._id] !== undefined && alts[m._id] !== m.alt && setAlt.mutate({ id: m._id, alt: alts[m._id] })} />
              <div className="flex gap-2">
                <button className={btnGhost} onClick={() => navigator.clipboard?.writeText(m.url)}>Copy URL</button>
                <button className={btnDanger} onClick={() => confirm('Delete this file? Pages using it will show a broken image.') && del.mutate(m._id)}>Delete</button>
              </div>
            </div>
          </div>
        ))}
        {list.data?.length === 0 && <p className="col-span-full text-slate-500">No media yet.</p>}
      </div>
    </div>
  );
}

export function MediaPicker({ onPick, onClose }: { onPick: (m: Media) => void; onClose: () => void }) {
  const { list } = useMedia();
  return (
    <Modal title="Choose media" onClose={onClose} wide>
      <div className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-4">
        {list.data?.map((m) => (
          <button key={m._id} onClick={() => { onPick(m); onClose(); }} className="overflow-hidden rounded-lg border text-left hover:ring-2 hover:ring-brand"><Thumb m={m} /><span className="block truncate p-2 text-xs">{m.originalName}</span></button>
        ))}
        {list.data?.length === 0 && <p className="col-span-full text-sm text-slate-500">Upload files in the Media Library first.</p>}
      </div>
    </Modal>
  );
}
