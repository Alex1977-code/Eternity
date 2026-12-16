// Kleiner Schlüssel-Wert-Speicher in IndexedDB: Die ganze Welt ist zu groß für localStorage.
let db = null;
const oeffne = () => (db ||= new Promise((ja, nein) => { const a = indexedDB.open('eternity', 1); a.onupgradeneeded = () => a.result.createObjectStore('welt'); a.onsuccess = () => ja(a.result); a.onerror = () => { db = null; nein(a.error); }; }));
const tu = async (art, fn) => { const d = await oeffne(); return new Promise((ja, nein) => { const t = d.transaction('welt', art), a = fn(t.objectStore('welt')); t.oncomplete = () => ja(a.result); t.onerror = t.onabort = () => nein(t.error); }); };
export const lies = (k) => tu('readonly', (s) => s.get(k));
export const schreib = (k, w) => tu('readwrite', (s) => s.put(w, k));
export const loesche = () => tu('readwrite', (s) => s.clear());
