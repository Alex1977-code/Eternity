// Service Worker der Web-Fassung: hält alle Dateien für das Spiel ohne Internet bereit.
// Hier in public/ ist er leer und wird nie angemeldet. app/baue.mjs setzt beim Bauen Fassung und Dateiliste mit Prüfsummen ein.
const FASSUNG = 'entwicklung', DATEIEN = [];
const NAME = `eternity-${FASSUNG}`, basis = new URL('./', self.location), adresse = (p) => new URL(p, basis).href, liste = new Map(DATEIEN.map(([p, h]) => [adresse(p), h]));
const summe = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');

// Erst wenn jede Datei da ist und ihre Prüfsumme stimmt, gilt die neue Fassung. Sonst bleibt die alte vollständig in Betrieb.
async function fuelle() {
  const neu = await caches.open(NAME), alte = []; for (const k of await caches.keys()) if (k.startsWith('eternity-') && k !== NAME) alte.push(await caches.open(k));
  const offen = [...liste];
  const hole = async (url, h) => {
    for (const c of [neu, ...alte]) { const a = await c.match(url); if (a && await summe(await a.clone().arrayBuffer()) === h) { if (c !== neu) await neu.put(url, a); return; } }
    for (const art of ['no-cache', 'reload']) {
      const a = await fetch(url, { cache: art, credentials: 'same-origin' }); if (!a.ok) continue; const b = await a.arrayBuffer();
      // Ohne Umleitungsvermerk und Übertragungsköpfe ablegen, sonst verweigert der Browser die Startseite
      if (await summe(b) === h) return neu.put(url, new Response(b, { status: 200, headers: { 'content-type': a.headers.get('content-type') || 'application/octet-stream' } }));
    }
    throw new Error(`${url} passt nicht zur Fassung ${FASSUNG}`);
  };
  await Promise.all(Array.from({ length: 5 }, async () => { for (let d; (d = offen.pop());) await hole(...d); }));
}
self.addEventListener('install', (e) => e.waitUntil(fuelle().catch(async (f) => {
  // Läuft schon eine alte Fassung, bleibt nichts Halbes liegen. Beim allerersten Mal darf der Rest beim nächsten Versuch weiterladen.
  if ((await caches.keys()).some((k) => k.startsWith('eternity-') && k !== NAME)) await caches.delete(NAME); throw f;
})));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('eternity-') && k !== NAME) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', (e) => { if (e.data === 'uebernimm') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== basis.origin) return;
  const start = e.request.mode === 'navigate' && (u.pathname === basis.pathname || u.pathname === `${basis.pathname}index.html`), ziel = start ? adresse('index.html') : u.origin + u.pathname;
  if (!liste.has(ziel)) return;      // /api und alles Fremde geht am Speicher vorbei
  e.respondWith(caches.open(NAME).then((c) => c.match(ziel)).then((a) => a || fetch(e.request)));
});
