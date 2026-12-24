// Handy-Apps: Fassung, Brücke, Service Worker und das gebaute Ergebnis. Was Android-Werkzeuge oder einen Bau braucht, wird ohne sie übersprungen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import vm from 'node:vm';
import { PUBLIC, FERTIG, APP, stelleZusammen, fuerAlte, summe, versionCode, werkzeuge, pruefeApk, lauf, dateien } from '../app/baue.mjs';
import { liesPng, schreibPng, symbol } from '../app/symbole.mjs';
import { Ausspruch, Sprachausgabe, gibDatei, dateienUeber } from '../public/ui/bruecke.js';
import { Chor } from '../public/ui/chor.js';

const lies = (p) => readFileSync(join(PUBLIC, p), 'utf8'), JAVA = join(APP, 'android/java/de/eternity/insel');
const W = (() => { try { return werkzeuge(); } catch { return null; } })(), APK = join(FERTIG, 'Eternity.apk'), ohneWerkzeug = W ? false : 'Android-Werkzeuge oder JDK nicht gefunden';

test('Alles, was Seite, Stile und Module laden, liegt in beiden Fassungen', () => {
  for (const art of ['app', 'web']) {
    const { inhalt } = stelleZusammen(art), gesehen = new Set(), offen = ['index.html']; const braucht = (p, von) => { assert.ok(inhalt.has(p), `${art}: ${p} fehlt (gebraucht von ${von})`); if (!gesehen.has(p)) { gesehen.add(p); offen.push(p); } };
    while (offen.length) {
      const p = offen.pop(), t = /\.(html|js|css|webmanifest)$/.test(p) ? inhalt.get(p).toString('utf8') : '', zu = (q) => posix.normalize(posix.join(posix.dirname(p), q));
      if (p.endsWith('.html')) for (const m of t.matchAll(/(?:src|href)="(?!data:|#)([^"]+)"/g)) { assert.ok(!m[1].startsWith('/'), `${m[1]} muss relativ sein, sonst läuft es in keinem Unterordner`); braucht(zu(m[1]), p); }
      if (p.endsWith('.css')) for (const m of t.matchAll(/url\((?!data:|#)['"]?([^'")]+)/g)) braucht(zu(m[1]), p);
      if (p.endsWith('.webmanifest')) for (const s of JSON.parse(t).icons) braucht(zu(s.src), p);
      if (p.endsWith('.js')) { for (const m of t.matchAll(/^\s*(?:import\b[^'"`;()]*?|export\b[^'"`;()]*?\bfrom\s*)['"]([^'"]+)['"]/gm)) braucht(m[1] === 'three' ? 'vendor/three.module.js' : zu(m[1]), p); for (const m of t.matchAll(/['"`]((?:foto|img|fonts)\/[\w.-]+\.\w+)['"`]/g)) braucht(m[1], p); }
    }
    assert.ok(gesehen.size > 60, `nur ${gesehen.size} Dateien gefunden`); assert.ok(!inhalt.has('handy.html')); assert.equal(inhalt.has('sw.js'), art === 'web');
    // Nichts wird von außen nachgeladen
    for (const [p, b] of inhalt) if (/\.(js|css|html)$/.test(p) && !p.startsWith('vendor/')) assert.ok(!/(?:src|href)="https?:|url\(['"]?https?:|(?:fetch|import)\(['"`]https?:/.test(b.toString('utf8')), `${p} lädt etwas aus dem Netz`);
    assert.match(inhalt.get('index.html').toString('utf8'), new RegExp(`<meta name="eternity-fassung" content="${art}:\\d{4}\\.\\d\\d\\.\\d\\d \\([0-9a-f]{8}\\)">`));
  }
});

// Was Safari erst ab 16.4 versteht, würde auf iOS 15 schon beim Lesen der Datei scheitern. Geprüft wird mit dem Leser, der in Node steckt.
test('Gebaute Fassungen starten ab iOS 15: keine Importkarte, keine zu neuen Sprachmittel', (t) => {
  const { inhalt } = stelleZusammen('web'), T = mkdtempSync(join(tmpdir(), 'eternity-alt-')); try {
    const seite = inhalt.get('index.html').toString('utf8'); assert.ok(!seite.includes('importmap')); assert.ok(seite.indexOf('src="alt.js"') > 0 && seite.indexOf('src="alt.js"') < seite.indexOf('type="module"')); const l = [...inhalt].filter(([p]) => p.endsWith('.js')); for (const [p, b] of l) assert.ok(!/from\s*['"]three['"]/.test(b.toString('utf8')), `${p} sucht noch nach „three“`);
    writeFileSync(join(T, 'l.json'), JSON.stringify(l.map(([p, b]) => [p, b.toString('utf8')]))); writeFileSync(join(T, 'lies.cjs'), `const a = require('internal/deps/acorn/acorn/dist/acorn'), aus = []; for (const [p, t] of JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'))) { try { a.parse(t, { ecmaVersion: 2022, sourceType: p === 'sw.js' || p === 'alt.js' ? 'script' : 'module' }); } catch (e) { aus.push(p + ': ' + e.message); } for (const k of a.tokenizer(t, { ecmaVersion: 2022, sourceType: 'module', allowHashBang: true })) if (k.type.label === 'regexp' && /\\(\\?<[=!]/.test(k.value.pattern)) aus.push(p + ': Rückschau in ' + k.value.pattern); if (/^\\s*static \\{/m.test(t)) aus.push(p + ': static {}'); } console.log(JSON.stringify(aus));`);
    let aus; try { aus = JSON.parse(lauf(process.execPath, ['--no-warnings', '--expose-internals', join(T, 'lies.cjs'), join(T, 'l.json')], 'Lesen').trim().split('\n').at(-1)); } catch (e) { if (/Cannot find module 'internal/.test(e.message)) return t.skip('dieses Node hat keinen eingebauten Leser'); throw e; } assert.deepEqual(aus, []);
  } finally { rmSync(T, { recursive: true, force: true }); }
});
test('Umschreiben für iOS 15 ändert nur, was es soll', () => {
  assert.equal(fuerAlte('welt/a.js', "import * as THREE from 'three';\nimport { x } from './three.js';\n"), "import * as THREE from '../vendor/three.module.js';\nimport { x } from './three.js';\n"); assert.equal(fuerAlte('haupt.js', "const t = \"from 'three'\";"), "const t = \"from 'three'\";"); assert.match(fuerAlte('haupt.js', "import {\n  A,\n  B\n} from 'three';"), /from '\.\/vendor\/three\.module\.js'/);
  const q = 'class A {\n\tstatic {\n\t\t/** x */\n\t\tthis.prototype.istA = true;\n\n\t}\n}\n[A.prototype.istA, Object.keys(new A()).length].join()', n = fuerAlte('vendor/b.js', q); assert.ok(!/static \{/.test(n)); assert.equal(vm.runInNewContext(n), 'true,0'); assert.equal(fuerAlte('sw.js', q), q);
});

test('Manifest: relative Pfade und Symbole in den angegebenen Größen', () => {
  const m = JSON.parse(lies('eternity.webmanifest')); assert.equal(m.start_url, './'); assert.equal(m.scope, './');
  for (const s of m.icons) { const b = liesPng(readFileSync(join(PUBLIC, s.src))); assert.equal(`${b.B}x${b.H}`, s.sizes); } for (const z of ['any', 'maskable']) for (const k of ['192x192', '512x512']) assert.ok(m.icons.some((s) => s.purpose === z && s.sizes === k));
  assert.equal(liesPng(readFileSync(join(PUBLIC, 'symbol/apfel-180.png'))).B, 180);
  const b = { B: 3, H: 2, d: Uint8Array.from({ length: 24 }, (_, i) => (i % 4 === 3 ? 255 : i * 10)) }; assert.deepEqual([...liesPng(schreibPng(b)).d], [...b.d]); assert.equal(liesPng(symbol(b, 7, 0.5)).B, 7);
});

test('Fassungsnummer steigt und bleibt unter der Grenze von Android', () => {
  const l = [new Date(2026, 11, 16, 9, 14), new Date(2026, 11, 16, 9, 15), new Date(2026, 11, 16, 23, 59), new Date(2026, 11, 17), new Date(2027, 0, 1)].map(versionCode); for (let i = 1; i < l.length; i++) assert.ok(l[i] > l[i - 1]); assert.ok(versionCode(new Date(2099, 11, 31, 23, 59)) < 2100000000);
});

// ---------- Service Worker in einer nachgebauten Umgebung ----------
function swWelt(quelle, netz, speicher, ort = 'https://insel.example/unter/ordner/') {
  const h = {}, schluessel = (x) => (typeof x === 'string' ? x : x.url), fach = (m) => ({ match: async (u) => m.get(schluessel(u))?.clone(), put: async (u, a) => { m.set(schluessel(u), a); }, keys: async () => [...m.keys()] });
  const caches = { open: async (n) => { if (!speicher.has(n)) speicher.set(n, new Map()); return fach(speicher.get(n)); }, keys: async () => [...speicher.keys()], delete: async (n) => speicher.delete(n) };
  const self = { location: new URL('sw.js', ort), addEventListener: (a, f) => { h[a] = f; }, skipWaiting() {}, clients: { claim: async () => {} } };
  vm.runInNewContext(quelle, { self, caches, crypto, URL, Map, Uint8Array, Array, Promise, Error, Response, fetch: async (u) => netz(schluessel(u)) });
  const tu = async (art, e = {}) => { let p; h[art]({ ...e, waitUntil: (q) => { p = q; }, respondWith: (q) => { p = q; } }); return p; }; return { tu, ort };
}
test('Service Worker: ganz oder gar nicht, /api bleibt außen vor', async () => {
  const { inhalt } = stelleZusammen('web'), quelle = inhalt.get('sw.js').toString('utf8'), speicher = new Map(), zu = (u) => inhalt.get(new URL(u).pathname.replace('/unter/ordner/', '')), gut = (u) => (zu(u) ? new Response(zu(u)) : new Response('', { status: 404 })), alter = (a) => [...speicher.keys()].filter((k) => k.startsWith(a));
  speicher.set('eternity-alt', new Map([['https://insel.example/unter/ordner/index.html', new Response('alt')]])); speicher.set('fremd', new Map());
  // Eine Datei kommt aus einer anderen Fassung: Die Einrichtung scheitert und hinterlässt nichts
  await assert.rejects(swWelt(quelle, (u) => (u.endsWith('/haupt.js') ? new Response('// von gestern') : gut(u)), speicher).tu('install'), /haupt\.js passt nicht/); await new Promise((r) => setTimeout(r, 50)); assert.deepEqual(alter('eternity-'), ['eternity-alt']);
  const s = swWelt(quelle, gut, speicher); await s.tu('install'); const name = alter('eternity-').find((k) => k !== 'eternity-alt'); assert.equal(speicher.get(name).size, inhalt.size - 1);
  await s.tu('activate'); assert.deepEqual([...speicher.keys()].sort(), [name, 'fremd'].sort());
  const hole = (pfad, mehr = {}) => s.tu('fetch', { request: { url: new URL(pfad, s.ort).href, method: 'GET', mode: 'cors', ...mehr } });
  assert.equal(await hole('/api/welt'), undefined); assert.equal(await hole('https://fremd.example/x.js'), undefined); assert.equal(await hole('haupt.js', { method: 'PUT' }), undefined); assert.equal(await hole('gibtesnicht.js'), undefined);
  assert.equal(await (await hole('./?weiter=1', { mode: 'navigate' })).text(), inhalt.get('index.html').toString('utf8')); assert.equal(summe(Buffer.from(await (await hole('foto/natur.bin')).arrayBuffer())), summe(inhalt.get('foto/natur.bin')));
  assert.match(lies('sw.js'), /FASSUNG = 'entwicklung', DATEIEN = \[\]/);
});

// ---------- Brücke ----------
const javaNach = () => { const ruf = []; return { ruf, stimmen: () => JSON.stringify([{ name: 'de-de-x-nfh-local', lang: 'de-DE' }, { name: 'de-de-x-deb-local', lang: 'de-DE' }]), sprich: (...a) => ruf.push(['sprich', ...a]), stille: () => ruf.push(['stille']), dateiAnfang: (...a) => { ruf.push(['anfang', ...a]); return true; }, dateiTeil: (t) => { ruf.push(['teil', t]); return true; }, dateiEnde: () => ruf.push(['ende']) }; };
test('Sprachausgabe über die Brücke: Der Chor spricht, endet und lässt sich abbrechen', async () => {
  const java = javaNach(), s = new Sprachausgabe(java); globalThis.speechSynthesis = s; globalThis.SpeechSynthesisUtterance = Ausspruch;
  try {
    const chor = new Chor({ an: true, laut: 0.8, uhr: {} }); assert.ok(chor.sprache, 'Lokale Stimmen schalten den Sprechchor von selbst ein'); assert.match(chor.info(), /Stimme 1 und Stimme 2/);
    chor.sprich({ text: 'Großer, gib uns Regen …', wer: 'vor', tempo: 1.1 }, 0, 0.9); assert.equal(java.ruf.length, 1); const [, id, text, stimme, hoehe, tempo, laut] = java.ruf[0]; assert.ok(!text.includes('…')); assert.match(stimme, /^de-de-x-/); assert.ok(hoehe > 1 && tempo > 1 && laut > 0.5 && laut <= 1);
    assert.ok(s.pending && !s.speaking); s.melde('start', id); assert.ok(s.speaking && !s.pending); assert.ok(chor.sprichtSelbst); s.melde('ende', id); assert.ok(!s.speaking && !s.pending); assert.ok(!chor.sprichtSelbst);
    chor.sprich({ text: 'Amen', wer: 'chor', tempo: 1 }, 1, 0.9); assert.ok(java.ruf.at(-1)[4] < 1, 'Der Chor klingt tiefer als der Vorsänger'); const zweite = java.ruf.at(-1)[1]; s.melde('start', zweite); chor.stumm(); assert.deepEqual(java.ruf.at(-1), ['stille']); assert.ok(!s.speaking); s.melde('fehler', zweite); await null; assert.ok(!chor.sprichtSelbst);
    let n = 0; s.addEventListener('voiceschanged', () => n++); s.melde('stimmen', 0); assert.equal(n, 1); let grund; const u = new Ausspruch('x'); u.onerror = (e) => { grund = e.error; }; s.speak(u); s.cancel(); await null; assert.equal(grund, 'canceled');
  } finally { delete globalThis.speechSynthesis; delete globalThis.SpeechSynthesisUtterance; }
});
test('Dateien wandern stückweise und unverändert über die Brücke', async () => {
  const java = javaNach(), d = new Uint8Array(1000003).map((_, i) => (i * 7) & 255); await gibDatei(java, new Blob([d], { type: 'application/json' }), 'eternity-1.json');
  assert.deepEqual(java.ruf[0], ['anfang', 'eternity-1.json', 'application/json']); assert.deepEqual(java.ruf.at(-1), ['ende']); const teile = java.ruf.filter((r) => r[0] === 'teil'); assert.equal(teile.length, 3); assert.ok(Buffer.concat(teile.map((t) => Buffer.from(t[1], 'base64'))).equals(Buffer.from(d)));
  // Der Knopf in haupt.js klickt einen Link mit „download“, alle anderen Links bleiben, wie sie sind
  let alt = 0, da; class A { constructor(h, n) { this.href = h; this.download = n; } hasAttribute() { return this.download !== undefined; } click() { alt++; } } dateienUeber((b, n) => { da = [b, n]; }, { HTMLAnchorElement: A, fetch: async () => new Response('welt') });
  new A('https://x/', undefined).click(); assert.equal(alt, 1); new A('blob:1', 'w.json').click(); await new Promise((r) => setTimeout(r, 20)); assert.equal(alt, 1); assert.equal(da[1], 'w.json'); assert.equal(await da[0].text(), 'welt');
});
test('Java und JavaScript kennen dieselben Aufrufe', () => {
  const main = readFileSync(join(JAVA, 'MainActivity.java'), 'utf8'), js = lies('app.js') + lies('ui/bruecke.js'), kann = new Set([...main.matchAll(/@JavascriptInterface public (?:synchronized )?\w+ (\w+)\(/g)].map((m) => m[1])), will = new Set([...js.matchAll(/\bjava\.(\w+)\(/g)].map((m) => m[1]));
  assert.deepEqual([...will].filter((x) => !kann.has(x)), []); assert.deepEqual([...kann].filter((x) => !will.has(x)), []);
  const block = /window\.eternityApp = \{([\s\S]*?)\n  \};/.exec(js)[1]; for (const [, n] of [...main.matchAll(/js\((?:String\.format\(Locale\.ROOT, )?"(\w+)\(/g), ...main.matchAll(/eternityApp\.(\w+)\(/g)]) assert.match(block, new RegExp(`^    ${n}\\b`, 'm'), `eternityApp.${n} fehlt`);
});

// ---------- Was Werkzeuge braucht ----------
test('Java: Adressen führen nie aus der App hinaus, Dateitypen stimmen', { skip: ohneWerkzeug }, () => {
  const T = mkdtempSync(join(tmpdir(), 'eternity-test-')); try {
    const q = join(T, 'de/eternity/insel'); mkdirSync(q, { recursive: true }); writeFileSync(join(q, 'Probe.java'), 'package de.eternity.insel; public class Probe { public static void main(String[] a) throws Exception { java.io.PrintStream o = new java.io.PrintStream(System.out, true, "UTF-8"); for (String p : new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(a[0])), "UTF-8").split("\\n", -1)) { String d = Dateien.datei(p); o.println(d + "|" + (d == null ? "" : Dateien.typ(d)) + "|" + Dateien.name(p)); } o.println(Dateien.eigen("https", "appassets.androidplatform.net") + "," + Dateien.eigen("http", "appassets.androidplatform.net") + "," + Dateien.eigen("https", "boese.example")); } }');
    const echte = [...stelleZusammen('app').inhalt.keys()], frech = ['/', '', '/../geheim', '/foto/../../x', '//etc/passwd', '/a//b', '/a\\b', '/./x', '/foto/']; writeFileSync(join(T, 'ein.txt'), [...frech, ...echte.map((p) => `/${p}`)].join('\n'));
    lauf(W.javac, ['-encoding', 'UTF-8', '-d', T, join(JAVA, 'Dateien.java'), join(q, 'Probe.java')], 'javac'); const aus = lauf(W.java, ['-cp', T, 'de.eternity.insel.Probe', join(T, 'ein.txt')], 'java').trim().split(/\r?\n/).map((z) => z.split('|'));
    assert.deepEqual(aus.slice(0, frech.length).map((z) => z[0]), ['index.html', 'index.html', ...Array(7).fill('null')]); echte.forEach((p, i) => { const [d, typ] = aus[frech.length + i]; assert.equal(d, p); if (!p.endsWith('.bin')) assert.notEqual(typ, 'application/octet-stream', `Kein Dateityp für ${p}`); }); assert.equal(aus.at(-1)[0], 'true,false,false'); assert.ok(aus.every((z) => !z[2] || !/[\\/]/.test(z[2])));
  } finally { rmSync(T, { recursive: true, force: true }); }
});
test('Fertige Android-App: Unterschrift, Rechte, Ausrichtung, vollständiger Inhalt', { skip: ohneWerkzeug || (existsSync(APK) ? false : 'noch nicht gebaut (node app/baue.mjs)') }, (t) => {
  const soll = stelleZusammen('app'), r = pruefeApk(APK, W, []); assert.deepEqual(r.rechte, ['android.permission.VIBRATE']); assert.match(r.info, /package: name='de\.eternity\.insel'/); assert.match(r.info, /minSdkVersion:'26'/); assert.match(r.info, /application-label:'Eternity'/); assert.match(r.unter, /CN=Eternity\r?$/m); assert.ok(r.inhalt.has('classes.dex'));
  const gebaut = /versionName='[^']*\((\w+)\)'/.exec(r.info)[1]; if (!soll.kennung.includes(gebaut)) return t.diagnostic('Die App ist älter als public/. Inhalt nicht verglichen, bitte neu bauen.');
  assert.deepEqual([...r.inhalt.keys()].filter((p) => p.startsWith('assets/')).sort(), [...soll.inhalt.keys()].map((p) => `assets/${p}`).sort()); for (const [p, b] of soll.inhalt) if (p !== 'index.html') assert.equal(r.inhalt.get(`assets/${p}`).crc, crc32(b), `${p} ist verändert`);
});
test('Fertiger Web-Ordner: Dateiliste und Prüfsummen stimmen', { skip: existsSync(join(FERTIG, 'web/sw.js')) ? false : 'noch nicht gebaut (node app/baue.mjs)' }, () => {
  const o = join(FERTIG, 'web'), l = JSON.parse(/DATEIEN = (\[\[.*\]\]);/.exec(readFileSync(join(o, 'sw.js'), 'utf8'))[1]); assert.deepEqual([...l.map(([p]) => p), 'sw.js'].sort(), dateien(o).filter((p) => p !== '_headers').sort()); for (const [p, h] of l) assert.equal(summe(readFileSync(join(o, p))), h, p);
});
