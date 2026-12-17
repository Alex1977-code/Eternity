// App-Hülle für Handy und Web-App. Läuft vor haupt.js und hängt sich danach an window.eternity an.
// Drei Fassungen: am Rechner (server.mjs, hier passiert fast nichts), „web“ (fertiger Ordner auf einer https-Adresse) und „app“ (Android-APK mit Java-Brücke).
// app/baue.mjs schreibt die Fassung als <meta name="eternity-fassung"> in index.html.
import { schreib, lies } from './ui/speicher.js';
import { lausche } from './ui/weck.js';
import { Ausspruch, Sprachausgabe, gibDatei, dateienUeber } from './ui/bruecke.js';

const $ = (s) => document.querySelector(s), java = window.EternityBruecke || null;
const [marke, kennung = ''] = ($('meta[name=eternity-fassung]')?.content || 'rechner').split(':'), fassung = java ? 'app' : marke;
// Unauffällig auf der Startseite: welche Fassung gerade läuft
{ const f = $('#fassung'); if (f) f.textContent = kennung ? `Version ${kennung}` : 'Version in Arbeit'; }
// windows: Eternity.exe. Sie hat keinen Server, reicht aber die Sprach-KI an LM Studio weiter
const ohneServer = fassung !== 'rechner', mitKi = fassung === 'windows', finger = matchMedia('(pointer: coarse)').matches, apfel = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const alsApp = !!java || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const merke = (k, w) => { try { if (w === undefined) return localStorage.getItem(k); localStorage.setItem(k, w); } catch { return null; } };
const el = (tag, text = '', klasse = '') => Object.assign(document.createElement(tag), { textContent: text, className: klasse });
const spielt = () => !!window.eternity && !document.body.classList.contains('titel');
let meldUhr; const melde = (t) => { const m = $('#meldung'); m.textContent = t; m.classList.add('da'); clearTimeout(meldUhr); meldUhr = setTimeout(() => m.classList.remove('da'), 3600); };
const bereit = new Promise((ja) => { const u = setInterval(() => { if (window.eternity) { clearInterval(u); ja(window.eternity); } }, 100); });

// ---------- Adresse: Nach einem Absturz geht es mit dem letzten Stand weiter ----------
const frage = new URLSearchParams(location.search); let weiter = frage.has('weiter');
if (frage.has('sparsam')) merke('eternity-grafik', 'sparsam');
if (frage.get('sw')) merke('eternity-sw', frage.get('sw'));
try { if (sessionStorage.getItem('eternity-weiter')) { sessionStorage.removeItem('eternity-weiter'); weiter = true; } } catch { /* gesperrt */ }
if (ohneServer && location.search) history.replaceState(null, '', location.pathname);

// ---------- Ohne Rechner im Hintergrund: Was /api braucht, verschwindet ----------
if (ohneServer) {
  const echt = window.fetch.bind(window), antwort = (d, status = 200) => Promise.resolve(new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } }));
  // Die Anfrage geht gar nicht erst hinaus. Sonst träfe sie auf einer gemieteten Adresse einen fremden Server.
  window.fetch = (was, mehr) => { const p = typeof was === 'string' ? was : was?.url || ''; return p.startsWith('/api/') && !(mitKi && p.startsWith('/api/ki/')) ? (p.startsWith('/api/netz') || p.startsWith('/api/welt?info') ? antwort({}) : antwort({ fehler: 'Das geht nur am Rechner' }, 404)) : echt(was, mehr); };
  if (!mitKi) merke('eternity-modell', '');
  const voll = $('#vollbild'), grafik = $('#grafik')?.closest('section'); if (!mitKi) $('#modell')?.closest('section')?.setAttribute('hidden', ''); $('#handyteil')?.setAttribute('hidden', '');
  if (!java && voll && grafik) grafik.append(voll);
}
if (finger || alsApp) {
  for (const p of document.querySelectorAll('#menue p')) if (/Lautstärke von Windows/.test(p.textContent)) p.textContent = `Brandung, Wind, Vögel, Regen, Feuer, Stimmen und Gesang richten sich danach, wo du gerade hinsiehst. Hörst du nichts, prüfe die Lautstärke${apfel ? ' und den Stummschalter an der Seite des Geräts' : ' für Medien an deinem Gerät'}.`;
  if (finger) for (const p of document.querySelectorAll('#menue p')) if (/rechte Maustaste/.test(p.textContent)) p.hidden = true;
  const c = $('#chorzeile-schalter'); if (c) for (const k of c.childNodes) if (k.nodeType === 3) k.textContent = k.textContent.replace('deines Browsers', 'deines Geräts');
}

// ---------- Startseite: sofort bedienbar, auch wenn die Insel noch entsteht ----------
// Jede Berührung weckt den Ton selbst. Das muss hier beginnen, denn auf dem iPhone zählt nur die Berührung, nicht das, was danach kommt.
lausche();
{ const zeigWeiter = () => { if (!window.eternity) $('#weiter').hidden = false; }; let da = false; try { da = !!localStorage.getItem('eternity-welt'); } catch { /* gesperrt */ }
  if (da) zeigWeiter(); else lies('haupt').then((t) => { if (t) zeigWeiter(); }).catch(() => {});
  let frueh = null; $('#start').addEventListener('click', (e) => { const b = e.target.closest('#neu, #weiter'); if (!b || window.eternity) return; e.stopImmediatePropagation(); frueh?.classList.remove('wartet'); frueh = b; b.classList.add('wartet'); $('#laden').textContent = 'Gleich geht es los …'; }, true);
  bereit.then(() => { if (!frueh) return; frueh.classList.remove('wartet'); if (!spielt() && !frueh.hidden) { if ($('#laden').textContent === 'Gleich geht es los …') $('#laden').textContent = ''; frueh.click(); } }); }

// ---------- Start: klare Worte statt einer stehenden Ladezeile ----------
{ let gl = null; try { gl = document.createElement('canvas').getContext('webgl2'); } catch { /* gesperrt */ }
  const sage = (t) => { const l = $('#laden'); if (l && !window.eternity) l.textContent = t; };
  // Die Fassung vom Rechner im Heimnetz braucht Importkarten, die gebauten Fassungen nicht (app/baue.mjs)
  if ($('script[type=importmap]') && HTMLScriptElement.supports?.('importmap') === false || apfel && $('script[type=importmap]') && !HTMLScriptElement.supports) setTimeout(() => sage('Dieser Browser ist zu alt für die Fassung vom Rechner. Nötig ist iOS 16.4. Die Web-App aus dem Ordner app/fertig/web läuft schon ab iOS 15.'), 300);
  else if (!gl) setTimeout(() => sage(apfel ? 'Dieses Gerät kann die Insel nicht zeichnen. Nötig ist mindestens iOS 15.' : 'Dieses Gerät kann die Insel nicht zeichnen (WebGL2 fehlt). Aktualisiere den Browser oder „Android System WebView“ im Play Store.'), 300);
  else { gl.getExtension('WEBGL_lose_context')?.loseContext(); if (ohneServer) for (const art of ['error', 'unhandledrejection']) addEventListener(art, (e) => { const g = e.reason?.message || e.message; if (g && !/konnten nicht/.test($('#laden')?.textContent || '')) sage(`Eternity konnte nicht starten: ${g}`); }); } }

// ---------- Weggelegt und wieder da ----------
let schlafZeit = -1e9, schlafLauf = null;
function schlafen() {
  if (!spielt()) return Promise.resolve(); const e = window.eternity; e.chor?.ton?.c?.suspend?.().catch?.(() => {}); e.chor?.abbrechen?.();
  if (performance.now() - schlafZeit < 2500) return schlafLauf; schlafZeit = performance.now();      // Java und Seite melden dasselbe Weglegen
  // Zuerst die Insel (sofort im schnellen Speicher), dann das Land, in dem man gerade ist. Die übrigen Länder sichert haupt.js nebenbei.
  return schlafLauf = (async () => { try { await e.sichern(false); if (e.sim !== e.haupt && e.sim.ort !== null) await schreib(`ort${e.sim.ort}`, e.sim.sichern()); } catch { /* der Stand im schnellen Speicher gilt */ } })();
}
function aufwachen() { if (spielt()) { const t = window.eternity.chor?.ton; if (t?.an !== false) t?.c?.resume?.().catch?.(() => {}); } wachBleiben(); }
// Am Rechner darf die Insel in einem verdeckten Tab weiterklingen, auf dem Handy nicht
if (finger || alsApp) document.addEventListener('visibilitychange', () => { if (document.hidden) schlafen(); else aufwachen(); });

// Der Bildschirm bleibt an, solange gespielt wird und die Zeit läuft
let wach = null;
async function wachBleiben() {
  const an = spielt() && !document.hidden && $('#tempo [data-t="0"]')?.getAttribute('aria-pressed') !== 'true';
  if (java) { if (an !== wach) java.wach(wach = an); return; }
  try { if (an && !wach) { wach = await navigator.wakeLock?.request('screen') || null; wach?.addEventListener('release', () => { wach = null; }); } else if (!an && wach) { const w = wach; wach = null; await w.release(); } } catch { /* Akkusparen oder nicht erlaubt */ }
}
if (finger || alsApp) setInterval(wachBleiben, 2000);

// Nimmt das System der Seite den Grafikspeicher weg (auf dem iPhone üblich), ist ein sauberer Neustart mit dem letzten Stand der sichere Weg
if (finger || alsApp) $('#flaeche').addEventListener('webglcontextlost', async () => {
  await schlafen(); const war = spielt();
  const neu = () => { try { const jetzt = Date.now(), l = JSON.parse(sessionStorage.getItem('eternity-verlust') || '[]').filter((t) => jetzt - t < 180000); l.push(jetzt); sessionStorage.setItem('eternity-verlust', JSON.stringify(l)); if (l.length > 1) merke('eternity-grafik', 'sparsam'); if (war && l.length < 4) sessionStorage.setItem('eternity-weiter', '1'); } catch { /* gesperrt */ } location.reload(); };
  if (document.hidden) document.addEventListener('visibilitychange', neu, { once: true }); else neu();
});
// iOS meldet die neue Größe nach dem Drehen manchmal zu früh, und Aufziehen mit zwei Fingern soll nie die Bedienung vergrößern
addEventListener('orientationchange', () => setTimeout(() => dispatchEvent(new Event('resize')), 350));
if (apfel) document.addEventListener('gesturestart', (e) => e.preventDefault());

// Sprachausgabe auf dem iPhone: erst ein Ausspruch während einer Berührung schaltet sie frei
if (apfel && window.speechSynthesis) addEventListener('pointerup', () => { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch { /* ohne Stimme weiter */ } }, { once: true });

// ---------- Zurück-Taste (Android): schließt erst, was offen ist. false heißt: nichts mehr offen ----------
function zurueck() {
  const B = document.body, d = [...document.querySelectorAll('dialog[open]')].at(-1), esc = () => B.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  document.activeElement?.matches?.('input, textarea') && document.activeElement.blur();
  if (d) { d.close(); return true; }
  if (B.classList.contains('titel')) return false;
  if (B.classList.contains('zielen') || B.classList.contains('waehlt')) { esc(); return true; }
  if (B.classList.contains('spricht')) { B.classList.remove('spricht'); return true; }
  if (B.dataset.blatt) { const b = $(`#leiste [data-blatt="${B.dataset.blatt}"]`); if (b) b.click(); else delete B.dataset.blatt; return true; }
  if (!$('#steckbrief').hidden) { esc(); return true; }
  if (!$('#region').hidden) { const b = $('#region header button'); if (b) { b.click(); return true; } }
  return false;
}

// ---------- Android: Brücke zur Java-Seite ----------
if (java) {
  const stimme = new Sprachausgabe(java);
  Object.defineProperty(window, 'speechSynthesis', { value: stimme, configurable: true }); Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Ausspruch, configurable: true, writable: true });
  dateienUeber((blob, name) => gibDatei(java, blob, name).catch((e) => melde(`Sichern fehlgeschlagen: ${e.message}`)));
  window.eternityApp = {
    zurueck,
    schlafen: () => { schlafen().finally(() => java.gespeichert()); },
    aufwachen,
    stimme: (art, id) => stimme.melde(art, id),
    datei: (wie) => melde(wie === 'gut' ? 'Welt als Datei gesichert.' : wie === 'abbruch' ? 'Nicht gesichert.' : 'Die Datei ließ sich nicht schreiben.'),
    // Aussparung für die Kamera: Android nennt die Ränder in Bildpunkten der Seite
    rand: (o, r, u, l) => { const s = document.body.style; s.setProperty('--oben', `${o}px`); s.setProperty('--rechts', `${r}px`); s.setProperty('--unten', `${u}px`); s.setProperty('--links', `${l}px`); dispatchEvent(new Event('resize')); },
  };
  java.bereit();
} else if (ohneServer && apfel && navigator.canShare) {
  // Auf dem iPhone führt der Teilen-Dialog zu „In Dateien sichern“, ein Download verschwindet in der Web-App
  dateienUeber((blob, name, sonst) => { const f = new File([blob], name, { type: blob.type }); if (!navigator.canShare({ files: [f] })) return sonst(); return navigator.share({ files: [f] }).catch((e) => { if (e.name !== 'AbortError') sonst(); }); });
}

// ---------- Vibration: kurz und leise bei Blitz und Einschlag ----------
const kannBeben = !!java || (finger && !apfel && !!navigator.vibrate); let bebt = merke('eternity-vibration') !== 'aus';
const STOSS = { blitz: 22, beschuss: 30, einschlag: 120 }; let letzterStoss = 0;
const stoss = (ms) => { if (!bebt || document.hidden || performance.now() - letzterStoss < 260) return; letzterStoss = performance.now(); if (java) java.vibriere(ms); else navigator.vibrate(ms); };

bereit.then((e) => {
  if (kannBeben) {
    const E = e.effekte, alt = E.signal; E.signal = function (s) { if (STOSS[s.typ]) stoss(STOSS[s.typ]); return alt.call(this, s); };
    const l = el('label'), h = Object.assign(el('input'), { type: 'checkbox', id: 'vibration', checked: bebt }); h.onchange = () => { bebt = h.checked; merke('eternity-vibration', bebt ? 'an' : 'aus'); if (bebt) stoss(30); }; l.append(h, ' Vibration bei Blitz und Einschlag'); $('#laut')?.closest('section')?.append(l);
  }
  if (ohneServer) { navigator.storage?.persist?.().catch(() => {}); const p = el('p', `Fassung ${kennung}`, 'appinfo'); p.id = 'appinfo'; $('#weltinfo')?.closest('section')?.append(p); }
  if (weiter && !$('#weiter').hidden) $('#weiter').click();
  hinweise(); if (fassung === 'web') offlineBereiten();
});

// ---------- Auf den Startbildschirm ----------
let einladung = null; addEventListener('beforeinstallprompt', (e) => { if (fassung !== 'web') return; e.preventDefault(); einladung = e; if (window.eternity) hinweise(); });
function hinweise() {
  if (alsApp || $('#apphinweis') || !finger && !(fassung === 'web' && einladung)) return; const d = el('div'); d.id = 'apphinweis';
  if (fassung === 'web' && apfel) {
    if (merke('eternity-hinweis') === 'weg') return; const zu = el('button', 'Verstanden'); zu.type = 'button'; zu.onclick = () => { merke('eternity-hinweis', 'weg'); d.remove(); };
    d.append(el('b', 'Als App spielen'), el('p', 'Tippe in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“. Danach startet Eternity im Vollbild und ohne Internet. Beginne deine Welt erst dort, denn das iPhone trennt den Speicher der App von dem in Safari.'), zu);
  } else if (fassung === 'web' && einladung) { const b = el('button', 'Als App installieren'); b.type = 'button'; b.onclick = async () => { const e = einladung; einladung = null; d.remove(); await e.prompt(); }; d.append(b); }
  else if (fassung === 'rechner' && /Android/.test(navigator.userAgent)) {
    // Im Heimnetz gibt es kein https und damit keine Web-App, aber die gebaute APK liegt gleich nebenan
    fetch('/eternity.apk', { method: 'HEAD' }).then((r) => { if (!r.ok) return; const a = el('a', 'Als Android-App herunterladen'); a.href = '/eternity.apk'; d.append(a); $('#start').append(d); }).catch(() => {}); return;
  } else return;
  $('#start').append(d);
}

// ---------- Ohne Internet spielen: Service Worker, nur in der fertigen Web-Fassung und nie am Rechner oder im Heimnetz ----------
async function offlineBereiten() {
  const info = (t) => { const p = $('#appinfo'); if (p) p.textContent = `Fassung ${kennung}. ${t}`; }, sw = navigator.serviceWorker;
  if (!sw || !isSecureContext) return info('Ohne https-Adresse bleibt die Welt gespeichert, aber das Spiel startet nur mit Verbindung.');
  if (merke('eternity-sw') === 'aus') { for (const r of await sw.getRegistrations()) if (r.scope === new URL('./', location.href).href) { await r.unregister(); for (const k of await caches.keys()) if (k.startsWith('eternity-')) await caches.delete(k); } return info('Offline-Speicher ist ausgeschaltet.'); }
  const h = location.hostname, daheim = /^(localhost|\[::1\]|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(h) || /\.(local|localhost|fritz\.box|lan|home)$/.test(h) || !h.includes('.');
  if (daheim && merke('eternity-sw') !== 'an') return info('Am Rechner und im Heimnetz ohne Offline-Speicher.');
  let laedtNeu = false; const hatte = !!sw.controller;
  sw.addEventListener('controllerchange', () => { if (!hatte || laedtNeu) return; laedtNeu = true; location.reload(); });
  // Eine neue Fassung wartet, bis man zustimmt oder das Spiel ganz geschlossen war. So laufen nie alte und neue Dateien gemischt.
  const angebot = (w) => { if ($('#appneu')) return; const b = el('button', 'Neue Fassung laden'); b.type = 'button'; b.id = 'appneu'; b.onclick = async () => { b.disabled = true; await schlafen(); if (spielt()) try { sessionStorage.setItem('eternity-weiter', '1'); } catch { /* gesperrt */ } w.postMessage('uebernimm'); }; document.body.append(b); };
  const schau = (w) => { if (!w) return; const f = () => { if (w.state === 'installed') { if (sw.controller) angebot(w); } else if (w.state === 'activated') info('Spielt auch ohne Internet.'); else if (w.state === 'redundant' && !sw.controller) info('Der Offline-Speicher ließ sich nicht füllen. Öffne die Seite noch einmal mit guter Verbindung.'); }; w.addEventListener('statechange', f); f(); };
  try {
    info(hatte ? 'Spielt auch ohne Internet.' : 'Dateien für das Spiel ohne Internet werden geladen …');
    const r = await sw.register('sw.js', { updateViaCache: 'none' }); schau(r.waiting); schau(r.installing); r.addEventListener('updatefound', () => schau(r.installing));
    if (r.active && !r.installing) info('Spielt auch ohne Internet.');
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  } catch (f) { info(`Offline-Speicher nicht verfügbar (${f.message}).`); }
}
