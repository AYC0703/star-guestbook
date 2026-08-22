import type { Message } from '../types';

const DB_NAME = 'star-guestbook';
const DB_VERSION = 1;
const STORE = 'messages';

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('starId', 'starId', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDB().then((db) => new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    const req = fn(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}

export const db = {
  getAll(): Promise<Message[]> {
    return tx('readonly', (s) => s.getAll() as IDBRequest<Message[]>);
  },
  put(msg: Message): Promise<void> {
    return tx('readwrite', (s) => s.put(msg) as IDBRequest<IDBValidKey>).then(() => undefined);
  },
  del(id: string): Promise<void> {
    return tx('readwrite', (s) => s.delete(id) as IDBRequest<undefined>).then(() => undefined);
  },
  clear(): Promise<void> {
    return tx('readwrite', (s) => s.clear() as IDBRequest<undefined>).then(() => undefined);
  },
};
