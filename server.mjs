// Kleiner lokaler Server ohne Abhängigkeiten: liefert die App aus und reicht Anfragen an LM Studio weiter.
// Ohne weitere Angaben ist er nur auf diesem Rechner erreichbar. Mit --netz dürfen auch Handys im WLAN mitspielen,
// aber nur mit dem Schlüssel aus dem QR-Code.
import http from 'node:http';
import { networkInterfaces } from 'node:os';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createReadStream, constants } from 'node:fs';
import { readFile, stat, writeFile, mkdir, rename, copyFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const HIER = fileURLToPath(new URL('.', import.meta.url)), WURZEL = join(HIER, 'public'), STAND = join(HIER, 'stand');
const HAUPT = +(process.env.PORT || 4242), NETZ = process.argv.includes('--netz');
const KI = (process.env.LMSTUDIO_URL || 'http://127.0.0.1:1234').replace(/\/$/, '');
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json', '.apk': 'application/vnd.android.package-archive' };

// ---------- Zugang aus dem Heimnetz ----------
const adressen = () => Object.entries(networkInterfaces()).flatMap(([name, l]) => l.filter((a) => a.family === 'IPv4' && !a.internal).map((a) => ({ name, ip: a.address })))
  .sort((a, b) => wert(b) - wert(a)).map((a) => a.ip);
const wert = ({ name, ip }) => (/^192\.168\./.test(ip) ? 3 : /^10\./.test(ip) ? 2 : /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ? 1 : 0) - (/vEthernet|WSL|Docker|VirtualBox|VMware|Hyper-V|Tailscale|VPN/i.test(name) ? 5 : 0);
let schluessel = null, PORT = HAUPT;
if (NETZ) {
  // Der Schlüssel bleibt gleich, damit ein Lesezeichen auf dem Handy weiter funktioniert
  const datei = join(STAND, 'schluessel.txt'); schluessel = (await readFile(datei, 'utf8').catch(() => '')).trim();
  if (!/^[a-z0-9]{10}$/.test(schluessel)) { schluessel = [...randomBytes(10)].map((b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''); await mkdir(STAND, { recursive: true }); await writeFile(datei, schluessel); }
}
const adresse = () => { const ip = adressen()[0]; return NETZ && ip ? `http://${ip}:${PORT}/?s=${schluessel}` : null; };
const gleich = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const eigen = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
const keks = (req) => /(?:^|;\s*)eternity=([a-z0-9]+)/.exec(req.headers.cookie || '')?.[1];

const sende = (res, code, daten) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(daten)); };
async function text(req, max) {
  const teile = []; let n = 0;
  for await (const teil of req) { n += teil.length; if (n > max) throw new Error('Anfrage zu groß'); teile.push(teil); }
  return Buffer.concat(teile).toString('utf8');
}

async function ki(req, res, pfad) {
  try {
    if (pfad === '/api/ki/modelle' && req.method === 'GET') {
      // Zeigt nur, was installiert ist, und lädt dabei nichts in den Speicher
      const a = await fetch(`${KI}/api/v0/models`, { signal: AbortSignal.timeout(4000) });
      if (!a.ok) return sende(res, 502, { fehler: `LM Studio antwortet mit ${a.status}` });
      const d = await a.json();
      return sende(res, 200, { modelle: (d.data || []).filter((m) => m.type !== 'embeddings').map((m) => ({ id: m.id, geladen: m.state === 'loaded' })) });
    }
    if (pfad === '/api/ki/antwort' && req.method === 'POST') {
      const { modell, nachrichten } = JSON.parse(await text(req, 200_000));
      const ende = new AbortController(), uhr = setTimeout(() => ende.abort(), 300_000);
      res.on('close', () => { if (!res.writableEnded) ende.abort(); });
      const a = await fetch(`${KI}/v1/chat/completions`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, signal: ende.signal,
        body: JSON.stringify({ model: modell, messages: nachrichten, temperature: 0.8, max_tokens: 1200, stream: false, reasoning_effort: 'none', chat_template_kwargs: { enable_thinking: false } }),
      });
      clearTimeout(uhr);
      const d = await a.json().catch(() => ({}));
      if (!a.ok) return sende(res, 502, { fehler: d.error?.message || d.error || `LM Studio antwortet mit ${a.status}` });
      const t = (d.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      return sende(res, t ? 200 : 502, t ? { text: t } : { fehler: 'Das Modell hat keine Antwort geliefert.' });
    }
    sende(res, 404, { fehler: 'Unbekannt' });
  } catch (e) {
    if (!res.headersSent && !res.destroyed) sende(res, 502, { fehler: e.name === 'TimeoutError' || e.name === 'AbortError' ? 'Zeitüberschreitung' : 'LM Studio ist nicht erreichbar' });
  }
}

// ---------- Gemeinsame Welt für Rechner und Handy ----------
const WELT = join(STAND, 'welt.json');
async function welt(req, res, info) {
  if (req.method === 'GET') {
    try {
      const s = await stat(WELT); if (info) { const k = JSON.parse(await readFile(join(STAND, 'welt-info.json'), 'utf8')); return sende(res, 200, { ...k, zeit: s.mtimeMs }); }
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'content-length': s.size, 'cache-control': 'no-store' }); return createReadStream(WELT).pipe(res);
    } catch { return sende(res, info ? 200 : 404, info ? {} : { fehler: 'Auf dem Rechner liegt noch keine Welt.' }); }
  }
  if (req.method !== 'PUT') return sende(res, 405, { fehler: 'Nicht erlaubt' });
  try {
    const t = await text(req, 80_000_000), d = JSON.parse(t), h = JSON.parse(d.haupt); if (!d.eternity || !Number.isFinite(h.takt)) throw new Error('Kein Spielstand');
    await mkdir(STAND, { recursive: true });
    // Eine Welt aus einer älteren Fassung bleibt einmalig als Kopie liegen, bevor sie ersetzt wird
    if (h.vorhaben) try { if (!(await readFile(WELT, 'utf8')).includes('\\"vorhaben\\"')) await copyFile(WELT, join(STAND, 'welt-alt.json'), constants.COPYFILE_EXCL); } catch { /* keine alte Welt oder schon kopiert */ }
    await writeFile(WELT + '.neu', t); await rename(WELT + '.neu', WELT); await writeFile(join(STAND, 'welt-info.json'), JSON.stringify({ saat: h.saat, takt: h.takt })); sende(res, 200, { gut: true });
  } catch (e) { sende(res, 400, { fehler: e.message }); }
}

const server = http.createServer(async (req, res) => {
  const host = (req.headers.host || '').replace(/:\d+$/, ''), selbst = host === 'localhost' || host === '127.0.0.1';
  // Nur die eigenen Namen gelten, sonst könnte eine fremde Webseite über einen umgebogenen Namen hereinkommen
  if (!selbst && !(NETZ && (adressen().includes(host) || host === process.env.ETERNITY_PROBE))) { res.writeHead(403); return res.end(); }
  let url, pfad; try { url = new URL(req.url, 'http://x'); pfad = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end(); }
  if (!eigen(req) || !selbst) {
    const s = url.searchParams.get('s');
    if (s !== null && NETZ && gleich(s, schluessel)) { res.writeHead(302, { location: '/', 'set-cookie': `eternity=${schluessel}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax` }); return res.end(); }
    if (!NETZ || !gleich(keks(req), schluessel)) { res.writeHead(403, { 'content-type': 'text/html; charset=utf-8' }); return res.end('<!DOCTYPE html><html lang="de"><meta name="viewport" content="width=device-width"><title>Eternity</title><body style="font:18px sans-serif;background:#0b1a20;color:#f4ecdb;padding:2em"><h1>Eternity</h1><p>Öffne auf dem Rechner das Menü und scanne dort den QR-Code. Er enthält den Schlüssel zu deiner Welt.</p>'); }
  }
  if (pfad.startsWith('/api/')) {
    // Nur die eigene Seite darf Daten abrufen und senden, keine fremde Webseite im selben Browser
    const ursprung = req.headers.origin; if (ursprung && ursprung !== `http://${req.headers.host}`) return sende(res, 403, { fehler: 'Fremder Ursprung' });
    if (pfad === '/api/netz') return sende(res, 200, { an: NETZ, url: eigen(req) ? adresse() : null, rechner: `http://localhost:${HAUPT}/` });
    if (pfad === '/api/welt') return welt(req, res, url.searchParams.has('info'));
    return ki(req, res, pfad);
  }
  // APP: Die fertige Android-App (node app/baue.mjs) liegt neben public/ und lässt sich im Heimnetz aufs Handy laden
  const apk = pfad === '/eternity.apk'; if (apk) res.setHeader('content-disposition', 'attachment; filename="Eternity.apk"');
  const datei = apk ? join(HIER, 'app', 'fertig', 'Eternity.apk') : normalize(join(WURZEL, pfad === '/' ? 'index.html' : pfad));
  if (!apk && !datei.startsWith(WURZEL + sep)) { res.writeHead(403); return res.end(); }
  try {
    const s = await stat(datei); if (!s.isFile()) throw 0;
    // Unveränderte Dateien werden nicht noch einmal übertragen. Das beschleunigt den Start auf dem Handy.
    const marke = `"${s.size.toString(36)}-${Math.round(s.mtimeMs).toString(36)}"`, kopf = { 'content-type': TYP[extname(datei)] || 'application/octet-stream', 'cache-control': 'no-cache', etag: marke };
    if (req.headers['if-none-match'] === marke) { res.writeHead(304, kopf); return res.end(); }
    res.writeHead(200, { ...kopf, 'content-length': s.size }); createReadStream(datei).pipe(res);
  } catch { res.writeHead(404); res.end('Nicht gefunden'); }
});

const oeffne = (seite = '/') => { if (process.argv.includes('--oeffnen') && process.platform === 'win32') spawn('cmd', ['/c', 'start', '', `http://localhost:${PORT}${seite}`], { detached: true, stdio: 'ignore' }).unref(); };
const starte = () => server.listen(PORT, NETZ ? process.env.ETERNITY_PROBE || '0.0.0.0' : '127.0.0.1');
server.on('listening', () => { console.log(`Eternity läuft auf http://localhost:${HAUPT}${adresse() ? `\nAuf dem Handy im selben WLAN: ${adresse()}` : NETZ ? '\nKeine Verbindung zum Heimnetz gefunden.' : ''}\nZum Beenden dieses Fenster schließen.`); oeffne(NETZ ? '/handy.html' : '/'); });
server.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') { console.error(e.message); process.exitCode = 1; return; }
  // Läuft Eternity schon am Rechner, bekommt das Handy einen eigenen Zugang daneben
  if (NETZ && PORT < HAUPT + 5) { PORT++; return starte(); }
  console.log(`Eternity läuft schon auf http://localhost:${PORT}`); oeffne();
});
starte();
