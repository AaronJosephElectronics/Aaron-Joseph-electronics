/**
 * Offline shared job queue between St. Joseph 2D and St. Joseph CNC
 * using IndexedDB + BroadcastChannel (same-origin, zero cloud required).
 */

export interface Synced2dJob {
  id: string;
  name: string;
  gcode: string;
  svg: string;
  source: 'st-joseph-2d';
  widthMm: number;
  heightMm: number;
  itemCount: number;
  multiPassThickness: boolean;
  updatedAt: number;
}

const DB_NAME = 'aje_cnc_2d_sync_v1';
const STORE_NAME = 'jobs';
const CHANNEL_NAME = 'aje_cnc_2d_sync_channel';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB failed'));
  });
}

function notifyChannel() {
  try {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.postMessage({ type: 'jobs-updated', ts: Date.now() });
    ch.close();
  } catch {
    // BroadcastChannel unavailable on older browsers
  }
}

export async function saveSynced2dJob(job: Synced2dJob): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(job);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Save failed'));
  });
  db.close();
  notifyChannel();
}

export async function listSynced2dJobs(): Promise<Synced2dJob[]> {
  try {
    const db = await openDb();
    const list = await new Promise<Synced2dJob[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as Synced2dJob[]) || []);
      req.onerror = () => reject(req.error ?? new Error('Read failed'));
    });
    db.close();
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function deleteSynced2dJob(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Delete failed'));
  });
  db.close();
  notifyChannel();
}

export function subscribeSynced2dJobs(onChange: () => void): () => void {
  let ch: BroadcastChannel | null = null;
  try {
    ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = () => onChange();
  } catch {
    ch = null;
  }
  const onFocus = () => onChange();
  window.addEventListener('focus', onFocus);
  return () => {
    if (ch) ch.close();
    window.removeEventListener('focus', onFocus);
  };
}
