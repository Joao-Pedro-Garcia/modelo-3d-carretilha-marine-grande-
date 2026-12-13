import type { PhotoMeta } from '../types';

/**
 * Armazenamento local das fotografias da desmontagem real (IndexedDB).
 * O arquivo original (Blob) é guardado SEM alteração; metadados ficam em um registro separado.
 */
const DB = 'caster400-fotos';
const VER = 1;

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('blobs')) db.createObjectStore('blobs');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

function tx<T>(stores: string[], mode: IDBTransactionMode, fn: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  return open().then(
    (db) =>
      new Promise((res, rej) => {
        const t = db.transaction(stores, mode);
        const req = fn(t);
        t.oncomplete = () => res(req ? (req.result as T) : undefined);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error);
      }),
  );
}

export async function addPhoto(blob: Blob, meta: PhotoMeta): Promise<void> {
  await tx(['meta', 'blobs'], 'readwrite', (t) => {
    t.objectStore('blobs').put(blob, meta.id);
    t.objectStore('meta').put({ ...meta, url: undefined });
  });
}

export async function updatePhotoMeta(meta: PhotoMeta): Promise<void> {
  await tx(['meta'], 'readwrite', (t) => {
    t.objectStore('meta').put({ ...meta, url: undefined });
  });
}

export async function deletePhoto(id: string): Promise<void> {
  await tx(['meta', 'blobs'], 'readwrite', (t) => {
    t.objectStore('meta').delete(id);
    t.objectStore('blobs').delete(id);
  });
}

export async function listPhotos(): Promise<PhotoMeta[]> {
  const r = await tx<PhotoMeta[]>(['meta'], 'readonly', (t) => t.objectStore('meta').getAll());
  return (r ?? []).sort((a, b) => a.createdAt - b.createdAt);
}

export async function getBlob(id: string): Promise<Blob | undefined> {
  return tx<Blob>(['blobs'], 'readonly', (t) => t.objectStore('blobs').get(id));
}

export async function clearPhotos(): Promise<void> {
  await tx(['meta', 'blobs'], 'readwrite', (t) => {
    t.objectStore('meta').clear();
    t.objectStore('blobs').clear();
  });
}

export const newPhotoId = () => `foto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
