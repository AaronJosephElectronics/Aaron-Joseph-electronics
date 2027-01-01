export interface SyncedCncJob {
  id: string;
  name: string;
  gcode: string;
  source: 'st-joseph-3d';
  widthMm: number;
  depthMm: number;
  heightMm: number;
  layerCount: number;
  hasOverhang: boolean;
  supportsEnabled: boolean;
  updatedAt: number;
  notes?: string;
}

const DB_NAME = 'aje_cnc_3d_sync_v1';
const DB_VERSION = 1;
const STORE_NAME = 'jobs';
const CHANNEL_NAME = 'aje_cnc_3d_sync_channel_v1';
const FALLBACK_KEY = 'aje_cnc_3d_sync_fallback_v1';

function openSyncDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open sync database'));
  });
}

function readFallbackJobs(): SyncedCncJob[] {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SyncedCncJob[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeFallbackJobs(jobs: SyncedCncJob[]) {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(jobs.slice(0, 10)));
  } catch {
    // ignore quota errors
  }
}

function notifySyncChange(jobId?: string) {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'jobs-updated', jobId, at: Date.now() });
      ch.close();
    }
  } catch {
    // ignore broadcast errors
  }
  try {
    window.dispatchEvent(new CustomEvent('aje-cnc-sync-updated', { detail: { jobId } }));
  } catch {
    // ignore event errors
  }
}

export async function listSyncedJobs(): Promise<SyncedCncJob[]> {
  try {
    const db = await openSyncDb();
    const jobs = await new Promise<SyncedCncJob[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as SyncedCncJob[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return jobs.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return readFallbackJobs().sort((a, b) => b.updatedAt - a.updatedAt);
  }
}

export async function saveSyncedJob(job: SyncedCncJob): Promise<void> {
  try {
    const db = await openSyncDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(job);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    const existing = readFallbackJobs().filter((item) => item.id !== job.id);
    writeFallbackJobs([job, ...existing]);
  }
  notifySyncChange(job.id);
}

export async function deleteSyncedJob(id: string): Promise<void> {
  try {
    const db = await openSyncDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    writeFallbackJobs(readFallbackJobs().filter((item) => item.id !== id));
  }
  notifySyncChange(id);
}

export function subscribeSyncedJobs(onUpdate: () => void): () => void {
  let ch: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = () => onUpdate();
    }
  } catch {
    ch = null;
  }

  const handleWindowEvent = () => onUpdate();
  const handleStorage = (e: StorageEvent) => {
    if (e.key === FALLBACK_KEY) onUpdate();
  };

  window.addEventListener('aje-cnc-sync-updated', handleWindowEvent);
  window.addEventListener('storage', handleStorage);

  return () => {
    if (ch) ch.close();
    window.removeEventListener('aje-cnc-sync-updated', handleWindowEvent);
    window.removeEventListener('storage', handleStorage);
  };
}
