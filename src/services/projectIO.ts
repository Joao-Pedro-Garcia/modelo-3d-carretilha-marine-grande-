import { useReelStore } from '../store/useReelStore';
import { addPhoto, clearPhotos, getBlob, listPhotos } from './photoDb';
import { usePhotoStore } from './photoStore';
import type { PhotoMeta } from '../types';

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

/** Exporta estado do projeto + fotografias (bytes originais em base64) para um único arquivo JSON. */
export async function exportProject(includePhotos = true) {
  const s = useReelStore.getState();
  const photos: (PhotoMeta & { data?: string })[] = [];
  if (includePhotos) {
    for (const m of await listPhotos()) {
      const b = await getBlob(m.id);
      photos.push({ ...m, data: b ? await blobToDataUrl(b) : undefined });
    }
  }
  const out = {
    app: 'simulador-caster-400-3bi',
    version: 1,
    exportedAt: new Date().toISOString(),
    state: { parts: s.parts, log: s.log, disIdx: s.disIdx, asmIdx: s.asmIdx },
    photos,
  };
  const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `caster400-3bi-projeto-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export async function importProject(file: File, replacePhotos: boolean) {
  const data = JSON.parse(await file.text());
  if (data?.app !== 'simulador-caster-400-3bi' || !data.state?.parts) throw new Error('Arquivo não é um projeto deste simulador.');
  useReelStore.getState().importProject(data.state);
  if (Array.isArray(data.photos) && data.photos.length) {
    if (replacePhotos) await clearPhotos();
    for (const p of data.photos as (PhotoMeta & { data?: string })[]) {
      if (!p.data) continue;
      const blob = await (await fetch(p.data)).blob();
      const { data: _d, ...meta } = p;
      void _d;
      await addPhoto(blob, meta);
    }
  }
  await usePhotoStore.getState().load();
}
