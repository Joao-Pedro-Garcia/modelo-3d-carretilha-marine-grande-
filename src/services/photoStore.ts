import { create } from 'zustand';
import type { PhotoMeta } from '../types';
import { addPhoto, deletePhoto, getBlob, listPhotos, newPhotoId, updatePhotoMeta } from './photoDb';
import { REFERENCE_PHOTOS } from '../data/references/photos';

interface PhotoState {
  photos: PhotoMeta[]; // fotos do usuário (com url de objeto)
  loaded: boolean;
  error: string | null;
  load: () => Promise<void>;
  add: (files: File[], base: Partial<PhotoMeta>) => Promise<void>;
  update: (meta: PhotoMeta) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

const urls = new Map<string, string>();
async function withUrl(m: PhotoMeta): Promise<PhotoMeta> {
  if (!urls.has(m.id)) {
    const b = await getBlob(m.id);
    if (b) urls.set(m.id, URL.createObjectURL(b));
  }
  return { ...m, url: urls.get(m.id) };
}

export const usePhotoStore = create<PhotoState>((set, get) => ({
  photos: [],
  loaded: false,
  error: null,
  load: async () => {
    try {
      const list = await listPhotos();
      set({ photos: await Promise.all(list.map(withUrl)), loaded: true, error: null });
    } catch (e) {
      set({ loaded: true, error: 'IndexedDB indisponível neste navegador: as fotos não serão salvas. ' + String(e) });
    }
  },
  add: async (files, base) => {
    for (const f of files) {
      const meta: PhotoMeta = {
        id: newPhotoId(), name: f.name, type: f.type, createdAt: Date.now(),
        stepId: base.stepId ?? '', partId: base.partId ?? '', position: base.position ?? '', orientation: base.orientation ?? '',
        nearby: base.nearby ?? '', notes: base.notes ?? '',
      };
      await addPhoto(f, meta); // arquivo original, sem recompressão
    }
    await get().load();
  },
  update: async (meta) => {
    await updatePhotoMeta(meta);
    set({ photos: get().photos.map((p) => (p.id === meta.id ? { ...meta, url: p.url } : p)) });
  },
  remove: async (id) => {
    await deletePhoto(id);
    const u = urls.get(id);
    if (u) URL.revokeObjectURL(u);
    urls.delete(id);
    set({ photos: get().photos.filter((p) => p.id !== id) });
  },
}));

/** Todas as fotos (referências do projeto + registradas pelo usuário). */
export function allPhotos(user: PhotoMeta[]): PhotoMeta[] {
  return [...REFERENCE_PHOTOS, ...user];
}
