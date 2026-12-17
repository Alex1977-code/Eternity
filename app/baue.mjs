// Baut aus public/ die Apps: app/fertig/Eternity.exe (Windows), app/fertig/Eternity.apk (Android) und app/fertig/web/ (iPhone und jedes andere Gerät).
// Aufruf: node app/baue.mjs            alle drei, die Exe nur unter Windows
//         node app/baue.mjs --exe      nur das Windows-Programm
//         node app/baue.mjs --web      nur die Web-App (braucht nur Node)
//         node app/baue.mjs --apk      nur Android
// Kein Gradle, keine Downloads: Es genügen Android-Werkzeuge und ein JDK, wie sie Unity oder Android Studio mitbringen.
import { createHash, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { liesPng, symbol, eckfarbe } from './symbole.mjs';

export const APP = dirname(fileURLToPath(import.meta.url)), WURZEL = dirname(APP), PUBLIC = join(WURZEL, 'public'), FERTIG = join(APP, 'fertig'), SCHLUESSEL = join(APP, 'schluessel');
export const MIN_SDK = 26, ZIEL_SDK = 36;
// Diese Dateien braucht nur der Server am Rechner. sw.js gehört nur in die Web-Fassung.
const NUR_RECHNER = new Set(['handy.html']), NUR_WEB = new Set(['sw.js']);
export class Fehler extends Error {}

// ---------- Dateien ----------
export function dateien(ordner, vor = '') {
  return readdirSync(join(ordner, vor), { withFileTypes: true }).flatMap((e) => { const p = vor ? `${vor}/${e.name}` : e.name; return /^(\.|Thumbs\.db$|desktop\.ini$)/i.test(e.name) ? [] : statSync(join(ordner, p)).isDirectory() ? dateien(ordner, p) : [p]; }).sort();
}
const lege = (p, inhalt) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, inhalt); };
export const summe = (b) => createHash('sha256').update(b).digest('hex').slice(0, 24);      // so lang wie in sw.js

// Symbole aus img/symbol.png. Sie liegen fertig in public/symbol und entstehen nur neu, wenn sich das Bild ändert.
export function symbole() {
  const q = readFileSync(join(PUBLIC, 'img/symbol.png')), ziel = join(PUBLIC, 'symbol'), marke = join(ziel, 'quelle.txt'), soll = `Erzeugt von app/baue.mjs aus img/symbol.png ${summe(q)}\n`, bild = liesPng(q);
  if (!existsSync(marke) || readFileSync(marke, 'utf8').replace(/\r/g, '') !== soll) { for (const [n, k, t] of [['symbol-192', 192, 1], ['symbol-512', 512, 1], ['maske-192', 192, 0.9], ['maske-512', 512, 0.9], ['apfel-180', 180, 1]]) lege(join(ziel, `${n}.png`), symbol(bild, k, t)); lege(marke, soll); }
  return bild;
}

// Was Safari auf iOS 15 noch nicht kann, wird beim Bauen umgeschrieben: Importkarte (erst ab iOS 16.4) und „static { }“ in Klassen (auch erst ab 16.4).
// Die Quellen bleiben, wie sie sind. test/app.test.js sucht in den gebauten Dateien nach zu neuen Sprachmitteln.
export function fuerAlte(p, text) {
  if (p === 'index.html') return text.replace(/<script type="importmap">[^<]*<\/script>\r?\n?/, '');
  if (!p.endsWith('.js') || p === 'sw.js' || p === 'alt.js') return text; const hin = posix.relative(posix.dirname(p), 'vendor/three.module.js');
  return text.replace(/^(\s*(?:import|export)\b[^'"`;]*?|\}\s*)from\s*(['"])three\2/gm, (m, vor, z) => `${vor}from ${z}${hin.startsWith('.') ? hin : `./${hin}`}${z}`)
    .replace(/^(\s*)static \{\s*((?:\/\*[\s\S]*?\*\/\s*)?this\.[^;{}]+;)\s*\}/gm, (m, vor, tun) => `${vor}static _${p.length}${vor.length} = (() => { ${tun} })();`);
}

// Eine Fassung zusammenstellen: alle Dateien aus public/, dazu die Kennung aus der Prüfsumme des ganzen Inhalts
export function stelleZusammen(art, jetzt = new Date()) {
  const weg = new Set([...NUR_RECHNER, ...(art === 'web' ? [] : NUR_WEB)]), inhalt = new Map(dateien(PUBLIC).filter((p) => !weg.has(p) && p !== 'symbol/quelle.txt').map((p) => { const b = readFileSync(join(PUBLIC, p)); return [p, /\.(js|html)$/.test(p) ? Buffer.from(fuerAlte(p, b.toString('utf8'))) : b]; }));
  for (const p of ['index.html', 'haupt.js', 'app.js', 'app.css', 'sim/simulation.js', 'vendor/three.module.js', 'foto/natur.bin', 'img/earth-blue-marble.jpg']) if (!inhalt.has(p)) throw new Fehler(`public/${p} fehlt. Ohne diese Datei läuft Eternity nicht.`);
  const h = createHash('sha256'); for (const [p, b] of inhalt) if (p !== 'sw.js') h.update(`${p}\0${summe(b)}\n`); const kurz = h.digest('hex').slice(0, 8), tag = datum(jetzt), kennung = `${tag} (${kurz})`;
  const seite = inhalt.get('index.html').toString('utf8'); if (!/<meta charset="utf-8">/i.test(seite)) throw new Fehler('In public/index.html fehlt die Zeile <meta charset="utf-8">, hinter die die Kennung der Fassung gehört.');
  inhalt.set('index.html', Buffer.from(seite.replace(/<meta charset="utf-8">/i, (m) => `${m}\n<meta name="eternity-fassung" content="${art}:${kennung}">`)));
  if (art === 'web') {
    const sw = inhalt.get('sw.js').toString('utf8'), liste = [...inhalt].filter(([p]) => p !== 'sw.js').map(([p, b]) => [p, summe(b)]), kopf = /const FASSUNG = 'entwicklung', DATEIEN = \[\];/; if (!kopf.test(sw)) throw new Fehler('public/sw.js hat nicht mehr die erwartete Kopfzeile mit FASSUNG und DATEIEN.');
    const f = createHash('sha256').update(JSON.stringify(liste)).digest('hex').slice(0, 12); inhalt.set('sw.js', Buffer.from(sw.replace(kopf, () => `const FASSUNG = '${f}', DATEIEN = ${JSON.stringify(liste)};`)));
  }
  return { inhalt, kennung };
}
const zwei = (n) => String(n).padStart(2, '0');
const datum = (d) => `${d.getFullYear()}.${zwei(d.getMonth() + 1)}.${zwei(d.getDate())}`;
// Jahr, Monat, Tag und Viertelstunde: steigt immer und passt bis 2099 unter Androids Grenze von 2 100 000 000
export const versionCode = (d) => +`${d.getFullYear()}${zwei(d.getMonth() + 1)}${zwei(d.getDate())}${zwei(d.getHours() * 4 + Math.floor(d.getMinutes() / 15))}`;

// ---------- Web-App ----------
export function baueWeb(jetzt) {
  const { inhalt, kennung } = stelleZusammen('web', jetzt), ziel = join(FERTIG, 'web'), neu = join(FERTIG, 'web.neu');
  rmSync(neu, { recursive: true, force: true }); for (const [p, b] of inhalt) lege(join(neu, p), b);
  // Schutz für die Veröffentlichung bei Cloudflare Pages: nur verschlüsselt, nicht in fremde Seiten einbettbar, keine Kamera, kein Mikrofon, kein Standort
  lege(join(neu, '_headers'), Buffer.from("/*\n  Strict-Transport-Security: max-age=31536000\n  X-Frame-Options: DENY\n  Content-Security-Policy: frame-ancestors 'none'; object-src 'none'; base-uri 'self'\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()\n"));
  tausche(neu, ziel); return { ziel, kennung, zahl: inhalt.size, groesse: [...inhalt.values()].reduce((a, b) => a + b.length, 0) };
}
// Unter Windows hält ein Virenscanner oder ein offener Ordner manchmal kurz fest
function tausche(neu, ziel) {
  for (let i = 0; ; i++) try { rmSync(ziel, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); renameSync(neu, ziel); return; } catch (e) { if (i > 5) throw new Fehler(`${ziel} lässt sich nicht ersetzen (${e.code}). Schließe Programme, die den Ordner offen haben.`); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400); }
}

// ---------- Werkzeuge suchen ----------
const exe = process.platform === 'win32' ? '.exe' : '', unter = (p) => { try { return readdirSync(p).map((n) => join(p, n)); } catch { return []; } };
const nummer = (p) => p.match(/(\d+)(?:\.(\d+))?(?:\.(\d+))?[^\\/]*$/)?.slice(1).reduce((a, x) => a * 1000 + +(x || 0), 0) ?? 0, neueste = (l) => l.sort((a, b) => nummer(b) - nummer(a));
export function werkzeuge() {
  const U = process.env, PF = [U.ProgramFiles, U['ProgramFiles(x86)'], U.ProgramW6432].filter(Boolean), LA = U.LOCALAPPDATA || join(homedir(), 'AppData/Local');
  const unity = neueste([...PF.flatMap((p) => unter(join(p, 'Unity/Hub/Editor'))), ...unter('/Applications/Unity/Hub/Editor')]).flatMap((e) => [join(e, 'Editor/Data/PlaybackEngines/AndroidPlayer'), join(e, 'PlaybackEngines/AndroidPlayer')]);
  const sdks = [U.ETERNITY_SDK, U.ANDROID_HOME, U.ANDROID_SDK_ROOT, join(LA, 'Android/Sdk'), join(homedir(), 'Android/Sdk'), join(homedir(), 'Library/Android/sdk'), 'C:/Android/Sdk', ...PF.map((p) => join(p, 'Android/android-sdk')), ...unity.map((u) => join(u, 'SDK'))].filter(Boolean);
  const jdks = [U.ETERNITY_JDK, U.JAVA_HOME, ...PF.flatMap((p) => [join(p, 'Android/Android Studio/jbr'), join(p, 'Android/Android Studio/jre'), ...['Eclipse Adoptium', 'Java', 'Microsoft', 'Amazon Corretto', 'Zulu', 'BellSoft'].flatMap((h) => neueste(unter(join(p, h))))]), ...unity.map((u) => join(u, 'OpenJDK'))].filter(Boolean);
  let sdk = null;
  for (const s of sdks) {
    const bt = neueste(unter(join(s, 'build-tools'))).find((b) => ['aapt2', 'zipalign'].every((n) => existsSync(join(b, n + exe))) && ['d8', 'apksigner'].every((n) => existsSync(join(b, `lib/${n}.jar`))));
    const pl = neueste(unter(join(s, 'platforms')).filter((p) => /android-\d+$/.test(p) && existsSync(join(p, 'android.jar')) && nummer(p) >= 33e6))[0];
    if (bt && pl) { sdk = { bt, jar: join(pl, 'android.jar'), api: +pl.match(/(\d+)$/)[1] }; if (sdk.api >= ZIEL_SDK) break; }
  }
  const jdk = jdks.find((j) => ['java', 'javac', 'jar', 'keytool'].every((n) => existsSync(join(j, 'bin', n + exe))) && javaVersion(j) >= 11);
  const fehlt = []; if (!sdk) fehlt.push(`die Android-Werkzeuge (build-tools mit aapt2, d8, zipalign, apksigner und eine Plattform ab android-33)`); if (!jdk) fehlt.push('ein Java-Entwicklungspaket (JDK ab 11)');
  if (fehlt.length) throw new Fehler(`Für die Android-App fehlen ${fehlt.join(' und ')}.\nAm einfachsten: im Unity Hub beim Editor „Android Build Support“ samt „SDK & NDK Tools“ und „OpenJDK“ hinzufügen, oder Android Studio installieren.\nLiegen sie woanders, nenne die Ordner in den Umgebungsvariablen ANDROID_HOME und JAVA_HOME.\nGesucht wurde in:\n  ${[...new Set([...(sdk ? [] : sdks), ...(jdk ? [] : jdks)])].join('\n  ')}`);
  const j = (n) => join(jdk, 'bin', n + exe);
  return { ...sdk, jdk, aapt2: join(sdk.bt, 'aapt2' + exe), zipalign: join(sdk.bt, 'zipalign' + exe), java: j('java'), javac: j('javac'), jarexe: j('jar'), keytool: j('keytool'), d8: join(sdk.bt, 'lib/d8.jar'), apksigner: join(sdk.bt, 'lib/apksigner.jar') };
}
function javaVersion(j) { try { return +(/JAVA_VERSION="(?:1\.)?(\d+)/.exec(readFileSync(join(j, 'release'), 'utf8'))?.[1] || 0); } catch { return 0; } }
export function lauf(prog, args, was, mehr = {}) {
  const r = spawnSync(prog, args, { encoding: 'utf8', maxBuffer: 1 << 28, windowsHide: true, ...mehr }); if (r.error) throw new Fehler(`${was}: ${r.error.message}`);
  if (r.status) throw new Fehler(`${was} ist fehlgeschlagen:\n${`${r.stdout}\n${r.stderr}`.trim().slice(-4000)}`); return r.stdout + r.stderr;
}

// ---------- Signaturschlüssel ----------
export function schluessel(W, ordner = SCHLUESSEL) {
  const p12 = join(ordner, 'eternity.p12'), wort = join(ordner, 'kennwort.txt');
  if (existsSync(p12) && existsSync(wort)) return { p12, wort, neu: false };
  if (existsSync(p12)) throw new Fehler(`Neben ${p12} fehlt kennwort.txt. Hole die Datei aus deiner Sicherung. Einen neuen Schlüssel lege ich nicht von selbst an, denn damit ließe sich die App auf dem Handy nicht mehr aktualisieren.`);
  mkdirSync(ordner, { recursive: true }); writeFileSync(wort, randomBytes(24).toString('base64url'), { mode: 0o600 });
  lauf(W.keytool, ['-genkeypair', '-keystore', `${p12}.neu`, '-storetype', 'PKCS12', '-storepass:file', wort, '-alias', 'eternity', '-keyalg', 'RSA', '-keysize', '3072', '-sigalg', 'SHA256withRSA', '-validity', '36500', '-dname', 'CN=Eternity'], 'Das Anlegen des Signaturschlüssels'); renameSync(`${p12}.neu`, p12);
  writeFileSync(join(ordner, 'NICHT LÖSCHEN.txt'), 'Mit diesem Schlüssel ist deine Eternity-App unterschrieben.\r\nAndroid nimmt ein Update über die vorhandene App nur an, wenn es mit demselben Schlüssel unterschrieben ist.\r\nGeht er verloren, musst du die App löschen und neu installieren, und die Welt darin ist weg, falls du sie nicht als Datei gesichert hast.\r\nLege eine Kopie dieses Ordners an einen sicheren Ort und gib ihn nicht weiter.\r\n'); return { p12, wort, neu: true };
}

// ---------- Android ----------
export function baueApk(jetzt = new Date()) {
  const W = werkzeuge(), { inhalt, kennung } = stelleZusammen('app', jetzt), T = mkdtempSync(join(tmpdir(), 'eternity-bau-')), t = (...p) => join(T, ...p), A = join(APP, 'android');
  try {
    for (const [p, b] of inhalt) lege(t('assets', p), b);
    // Adaptives Symbol: 108 dp groß, sicher sichtbar ist ein Kreis von 66 dp. Der Kreis im Bild misst 82 % der Kante.
    const bild = symbole(); for (const [d, n] of [['mdpi', 108], ['hdpi', 162], ['xhdpi', 216], ['xxhdpi', 324], ['xxxhdpi', 432]]) lege(t('res2', `mipmap-${d}`, 'symbol_vorn.png'), symbol(bild, n, 0.76));
    lege(t('res2/values/symbolgrund.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="symbolgrund">${eckfarbe(bild)}</color></resources>\n`);
    lauf(W.aapt2, ['compile', '--dir', join(A, 'res'), '-o', t('a.zip')], 'aapt2 compile'); lauf(W.aapt2, ['compile', '--dir', t('res2'), '-o', t('b.zip')], 'aapt2 compile (Symbol)');
    const ziel = Math.min(ZIEL_SDK, W.api), code = versionCode(jetzt); mkdirSync(t('gen')); mkdirSync(t('klassen')); mkdirSync(t('dex'));
    lauf(W.aapt2, ['link', '-o', t('roh.apk'), '-I', W.jar, '--manifest', join(A, 'AndroidManifest.xml'), '--java', t('gen'), '--min-sdk-version', String(MIN_SDK), '--target-sdk-version', String(ziel), '--version-code', String(code), '--version-name', kennung, '--auto-add-overlay', t('a.zip'), t('b.zip')], 'aapt2 link');
    const quellen = [join(A, 'java'), t('gen')].flatMap((o) => dateien(o).filter((p) => p.endsWith('.java')).map((p) => join(o, p)));
    lauf(W.javac, ['-encoding', 'UTF-8', '-source', '8', '-target', '8', '-Xlint:-options', '-Xlint:-deprecation', '-bootclasspath', [W.jar, join(W.bt, 'core-lambda-stubs.jar')].join(delimiter), '-d', t('klassen'), ...quellen], 'javac');
    lauf(W.java, ['-cp', W.d8, 'com.android.tools.r8.D8', '--release', '--min-api', String(MIN_SDK), '--lib', W.jar, '--output', t('dex'), ...dateien(t('klassen')).map((p) => t('klassen', p))], 'd8');
    lauf(W.jarexe, ['-ufM', t('roh.apk'), '-C', t('dex'), 'classes.dex'], 'Das Einpacken des Programmcodes');
    // Nicht über aapt2 -A: Unter Windows landen Unterordner dort mit Rückstrichen im Archiv und Android findet sie nicht. Bilder sind schon dicht gepackt und bleiben, wie sie sind.
    const dicht = (p) => /\.(webp|png|jpe?g|woff2|mp3|ogg)$/i.test(p); for (const [art, l] of [['-u0fM', [...inhalt.keys()].filter(dicht)], ['-ufM', [...inhalt.keys()].filter((p) => !dicht(p))]]) { writeFileSync(t('liste.txt'), l.map((p) => `"assets/${p}"`).join('\n')); lauf(W.jarexe, [art, t('roh.apk'), `@${t('liste.txt').replaceAll('\\', '/')}`], 'Das Einpacken der Dateien', { cwd: T }); }
    lauf(W.zipalign, ['-f', '-p', '4', t('roh.apk'), t('eben.apk')], 'zipalign');
    const S = schluessel(W), aus = t('Eternity.apk');
    lauf(W.java, ['-jar', W.apksigner, 'sign', '--ks', S.p12, '--ks-key-alias', 'eternity', '--ks-pass', `file:${S.wort}`, '--min-sdk-version', String(MIN_SDK), '--v4-signing-enabled', 'false', '--out', aus, t('eben.apk')], 'Das Unterschreiben');
    pruefeApk(aus, W, [...inhalt.keys()]);
    mkdirSync(FERTIG, { recursive: true }); const apk = join(FERTIG, 'Eternity.apk'); lege(`${apk}.neu`, readFileSync(aus)); tausche(`${apk}.neu`, apk);
    return { apk, kennung, code, ziel, groesse: statSync(apk).size, neu: S.neu, W };
  } finally { rmSync(T, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
}

// Liest das Inhaltsverzeichnis einer ZIP-Datei: Name → { roh, gepackt, art, crc }
export function zipInhalt(pfad) {
  const b = readFileSync(pfad); let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--; const n = b.readUInt16LE(e + 10); let o = b.readUInt32LE(e + 16); const m = new Map();
  for (let i = 0; i < n; i++) { const l = b.readUInt16LE(o + 28); m.set(b.toString('utf8', o + 46, o + 46 + l), { art: b.readUInt16LE(o + 10), crc: b.readUInt32LE(o + 16), gepackt: b.readUInt32LE(o + 20), roh: b.readUInt32LE(o + 24) }); o += 46 + l + b.readUInt16LE(o + 30) + b.readUInt16LE(o + 32); }
  return m;
}
export function pruefeApk(apk, W, soll) {
  const unter = lauf(W.java, ['-jar', W.apksigner, 'verify', '--verbose', '--print-certs', '--min-sdk-version', String(MIN_SDK), apk], 'Die Prüfung der Unterschrift'); if (!/Verified using v2 scheme[^\n]*: true/.test(unter) && !/Verified using v3 scheme[^\n]*: true/.test(unter)) throw new Fehler('Die Unterschrift der App ist ungültig.');
  lauf(W.zipalign, ['-c', '-p', '4', apk], 'Die Prüfung der Ausrichtung');
  const info = lauf(W.aapt2, ['dump', 'badging', apk], 'Die Prüfung der App-Angaben'), rechte = [...info.matchAll(/uses-permission(?:-sdk-\d+)?: name='([^']+)'/g)].map((m) => m[1]);
  if (rechte.some((r) => r !== 'android.permission.VIBRATE')) throw new Fehler(`Die App verlangt unerwartete Rechte: ${rechte.join(', ')}`);
  const z = zipInhalt(apk), fehlt = soll.filter((p) => !z.has(`assets/${p}`)); if (fehlt.length) throw new Fehler(`In der App fehlen Dateien: ${fehlt.slice(0, 10).join(', ')}`); if (z.get('resources.arsc')?.art !== 0) throw new Fehler('resources.arsc darf nicht gepackt sein.');
  return { unter, info, rechte, inhalt: z };
}

// ---------- Windows ----------
// Ein Fensterprogramm aus app/windows/Eternity.cs, übersetzt mit dem C#-Übersetzer von Windows. Die Spieldateien stecken als ein Paket darin: Länge des Verzeichnisses, Verzeichnis, Dateien.
// Die drei Bausteine von WebView2 (Microsoft, frei weiterzugeben) bringen Office, Visual Studio und viele andere Programme mit. Wer sie selbst hat, legt sie in app/windows/webview2/
const PROG = [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean);
function webview2() {
  const wo = [join(APP, 'windows/webview2'), ...PROG.flatMap((p) => [join(p, 'Microsoft Office/root/Office16/ADDINS/Microsoft Power Query for Excel Integrated/bin'), ...['BuildTools', 'Community', 'Professional', 'Enterprise'].map((v) => join(p, `Microsoft Visual Studio/2022/${v}/Common7/IDE/CommonExtensions/Microsoft/Markdown`)), ...unter(p), ...unter(p).flatMap(unter)])];
  for (const o of wo) { const l = [join(o, 'runtimes/win-x64/native/WebView2Loader.dll'), join(o, 'WebView2Loader.dll')].find((d) => existsSync(d) && istX64(d)), [k, f] = ['Core', 'WinForms'].map((n) => join(o, `Microsoft.Web.WebView2.${n}.dll`)); if (l && existsSync(k) && existsSync(f)) return { 'WebView2Loader.dll': l, 'Microsoft.Web.WebView2.Core.dll': k, 'Microsoft.Web.WebView2.WinForms.dll': f }; }
  throw new Fehler('Für das Windows-Programm fehlen die Bausteine von WebView2 (Microsoft.Web.WebView2.Core.dll, .WinForms.dll und WebView2Loader.dll). Sie stecken im kostenlosen Paket „Microsoft.Web.WebView2“ von nuget.org. Lege sie in app/windows/webview2/.');
}
const istX64 = (p) => { const b = readFileSync(p); return b.readUInt16LE(b.readUInt32LE(0x3c) + 4) === 0x8664; };
// Symboldatei aus mehreren PNG-Größen
function ico(bild) { const l = [16, 32, 48, 256].map((k) => [k, symbol(bild, k, 1)]), kopf = Buffer.alloc(6 + 16 * l.length); kopf.writeUInt16LE(1, 2); kopf.writeUInt16LE(l.length, 4); let ab = kopf.length; l.forEach(([k, b], i) => { const o = 6 + i * 16; kopf[o] = kopf[o + 1] = k % 256; kopf.writeUInt16LE(1, o + 4); kopf.writeUInt16LE(32, o + 6); kopf.writeUInt32LE(b.length, o + 8); kopf.writeUInt32LE(ab, o + 12); ab += b.length; }); return Buffer.concat([kopf, ...l.map(([, b]) => b)]); }
export function packe(inhalt) { let ab = 0; const v = Buffer.from([...inhalt].map(([p, b]) => { const z = `${p}\t${ab}\t${b.length}`; ab += b.length; return z; }).join('\n')), n = Buffer.alloc(4); n.writeInt32LE(v.length); return Buffer.concat([n, v, ...inhalt.values()]); }
export function baueExe(jetzt, bild) {
  if (process.platform !== 'win32') throw new Fehler('Das Windows-Programm lässt sich nur unter Windows bauen.'); const csc = join(process.env.WINDIR || 'C:/Windows', 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'); if (!existsSync(csc)) throw new Fehler(`Der C#-Übersetzer fehlt: ${csc}`);
  const W = webview2(), { inhalt, kennung } = stelleZusammen('windows', jetzt), T = mkdtempSync(join(tmpdir(), 'eternity-exe-')), t = (n) => join(T, n), ziel = join(FERTIG, 'Eternity.exe'), nr = `${jetzt.getFullYear()}.${jetzt.getMonth() + 1}.${jetzt.getDate()}.${jetzt.getHours() * 60 + jetzt.getMinutes()}`;
  try {
    lege(t('inhalt'), packe(inhalt)); lege(t('e.ico'), ico(bild)); lege(t('e.cs'), readFileSync(join(APP, 'windows/Eternity.cs'), 'utf8').replace(/Version\("1\.0\.0\.0"\)/g, `Version("${nr}")`));
    const dll = Object.entries(W), bezug = ['System.dll', 'System.Core.dll', 'System.Drawing.dll', 'System.Windows.Forms.dll', 'System.Net.Http.dll', 'System.Web.Extensions.dll'];
    lauf(csc, ['/nologo', '/codepage:65001', '/target:winexe', '/optimize+', '/platform:x64', `/out:${t('Eternity.exe')}`, `/win32icon:${t('e.ico')}`, `/win32manifest:${join(APP, 'windows/Eternity.manifest')}`, `/resource:${t('inhalt')},inhalt`, ...dll.map(([n, p]) => `/resource:${p},${n}`), ...dll.slice(1).map(([, p]) => `/reference:${p}`), ...bezug.map((b) => `/reference:${b}`), t('e.cs')], 'Das Übersetzen des Windows-Programms');
    mkdirSync(FERTIG, { recursive: true }); try { rmSync(ziel, { force: true }); writeFileSync(ziel, readFileSync(t('Eternity.exe'))); } catch (e) { throw new Fehler(`${ziel} lässt sich nicht ersetzen (${e.code}). Schließe Eternity und baue noch einmal.`); }
    return { ziel, kennung, groesse: statSync(ziel).size, nr };
  } finally { rmSync(T, { recursive: true, force: true, maxRetries: 5 }); }
}

// ---------- Ablauf ----------
const mb = (n) => `${(n / 1048576).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const nur = process.argv.slice(2), alles = !['--web', '--apk', '--exe'].some((n) => nur.includes(n)), t0 = performance.now(), jetzt = new Date(); let schlecht = false;
  const tu = (f) => { try { f(); } catch (e) { schlecht = true; console.error(`\nFEHLER: ${e instanceof Fehler ? e.message : e.stack}`); } };
  let bild; tu(() => { bild = symbole(); });
  if (nur.includes('--exe') || alles && process.platform === 'win32') tu(() => { const r = baueExe(jetzt, bild); console.log(`Windows-App fertig: ${r.ziel}\n                    ${mb(r.groesse)}, Fassung ${r.kennung}, ab Windows 10`); });
  if (alles || nur.includes('--web')) tu(() => { const r = baueWeb(jetzt); console.log(`Web-App fertig:     ${r.ziel}\n                    ${r.zahl} Dateien, ${mb(r.groesse)}, Fassung ${r.kennung}`); });
  if (alles || nur.includes('--apk')) tu(() => { const r = baueApk(jetzt); console.log(`Android-App fertig: ${r.apk}\n                    ${mb(r.groesse)}, Fassung ${r.kennung}, Nummer ${r.code}, ab Android 8, Unterschrift und Inhalt geprüft`); if (r.neu) console.log(`\nWICHTIG: In ${SCHLUESSEL} liegt jetzt dein Signaturschlüssel.\nLege eine Kopie des Ordners an einen sicheren Ort. Ohne ihn gibt es keine Updates über die vorhandene App.`); });
  console.log(`\n${schlecht ? 'Nicht alles hat geklappt.' : 'Fertig.'} Dauer ${((performance.now() - t0) / 1000).toFixed(1)} s`); process.exitCode = schlecht ? 1 : 0;
}
