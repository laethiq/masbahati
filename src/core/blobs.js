/**
 * Files the person adds from the phone (a dua recording, a font), kept in the app (IndexedDB).
 * Keys: 'audio:<duaId>', 'font:custom'.
 */
const DB = 'masbahati-files';
const STORE = 'files';
let dbPromise = null;

function db() {
  if (!globalThis.indexedDB) return Promise.reject(new Error('no storage'));
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { dbPromise = null; reject(req.error); };
  });
  return dbPromise;
}

function run(mode, fn) {
  return db().then((d) => new Promise((resolve, reject) => {
    const tx = d.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

/** Saves { blob, name, type }. */
export const putFile = (key, file) => run('readwrite', (s) => s.put({ blob: file, name: file.name || '', type: file.type || '' }, key));
/** { blob, name, type } or undefined. */
export const getFile = (key) => run('readonly', (s) => s.get(key)).catch(() => undefined);
export const delFile = (key) => run('readwrite', (s) => s.delete(key)).catch(() => {});
