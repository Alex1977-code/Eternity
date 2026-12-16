// Kleiner Schlüssel-Wert-Speicher in IndexedDB: Die ganze Welt ist zu groß für localStorage.
const DB = 'eternity', ALT = 'eternity-sicherung';
const offen = new Map();
const oeffne = (name) => { let d = offen.get(name); if (!d) offen.set(name, d = new Promise((ja, nein) => { const a = indexedDB.open(name, 1); a.onupgradeneeded = () => a.result.createObjectStore('welt'); a.onsuccess = () => ja(a.result); a.onerror = () => { offen.delete(name); nein(a.error); }; })); return d; };
const tu = async (art, fn, name = DB) => { const d = await oeffne(name); return new Promise((ja, nein) => { const t = d.transaction('welt', art), a = fn(t.objectStore('welt')); t.oncomplete = () => ja(a?.result); t.onerror = t.onabort = () => nein(t.error || new Error('Speichern abgebrochen')); }); };
export const lies = (k) => tu('readonly', (s) => s.get(k));
export const schreib = (k, w) => tu('readwrite', (s) => s.put(w, k));
export const loesche = () => tu('readwrite', (s) => s.clear());
// Eine ganze Welt auf einmal: entweder steht danach alles da oder alles Bisherige. So mischen sich nie Länder zweier Welten
export const ersetze = (eintraege) => tu('readwrite', (s) => { s.clear(); for (const [k, w] of eintraege) s.put(w, k); });

// Wie ein Stand heißt und wie alt er ist, ohne ihn zu bauen. null: nicht lesbar
export function kopf(text) { try { const d = JSON.parse(text); return d && Number.isFinite(d.takt) && Array.isArray(d.wesen) ? { saat: d.saat, takt: d.takt, alt: !d.vorhaben } : null; } catch { return null; } }
// Alle Kopien der Insel, die jüngste zuerst. Beschädigte stehen am Ende, damit nie eine heile übergangen wird
export const reihe = (texte) => texte.filter(Boolean).map((text) => ({ text, k: kopf(text) })).sort((a, b) => (b.k?.takt ?? -1) - (a.k?.takt ?? -1));
export const landSaat = (saat, i) => (saat * 31 + i * 977) % 1e9;
// Gehört ein gespeichertes Land zu dieser Insel?
export const gehoert = (text, saat, i) => { const k = kopf(text); return !!k && k.saat === landSaat(saat, i); };

// Bevor eine Welt aus einer älteren Fassung zum ersten Mal neu gespeichert wird, bleibt sie unverändert liegen: in einer eigenen Datenbank,
// die sonst niemand anfasst, als fertige Datei im Format von „Als Datei sichern“. Ein vorhandener Eintrag wird nie überschrieben.
export async function bewahreAlt(haupt) {
  const k = kopf(haupt); if (!k?.alt) return false; const name = `${k.saat}@${k.takt}`; if (await tu('readonly', (s) => s.getKey(name), ALT)) return true;
  const orte = []; for (const i of (await lies('laender').catch(() => null)) || []) { const t = await lies(`ort${i}`).catch(() => null); if (t && gehoert(t, k.saat, i)) orte.push(t); }
  const datei = JSON.stringify({ eternity: 1, haupt, orte }); await tu('readwrite', (s) => s.put(datei, name), ALT);
  if ((await tu('readonly', (s) => s.get(name), ALT))?.length !== datei.length) throw new Error('Die Sicherung der alten Welt ist unvollständig'); return true;
}
// Wird eine Welt durch eine andere ersetzt, liegt sie hier noch einmal bereit, bis wieder eine ersetzt wird
export const bewahreVorige = (datei) => tu('readwrite', (s) => s.put(datei, 'vorige'), ALT);
export const alteWelten = () => tu('readonly', (s) => s.getAllKeys(), ALT).catch(() => []);
export const alteWelt = (name) => tu('readonly', (s) => s.get(name), ALT);
