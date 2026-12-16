// Der Ton des ganzen Spiels hängt an einem AudioContext. Safari lässt ihn nur während einer Berührung anlaufen, und zwar erst beim Loslassen.
// Deshalb weckt jede Berührung ihn selbst, schon auf der Startseite und auch nach einem Anruf oder der Bildschirmsperre.
let c = null, uhr = 0, seit = 0, still = null; const ZEICHEN = ['touchend', 'pointerup', 'click', 'keydown'];
const stumm = () => { try { return localStorage.getItem('eternity-ton') === 'aus'; } catch { return false; } };

export function kontext() { if (!c) { const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (C) c = new C({ latencyHint: 'playback' }); } return c; }      // größerer Puffer: kein Knistern, wenn der Rechner kurz beschäftigt ist
// Muss unmittelbar in der Berührung laufen, nie erst nach einem await. anders: auch wenn der Ton ausgeschaltet ist
export function wecke(anders = false) {
  if (!anders && stumm()) return null; const k = kontext(); if (!k) return null; const jetzt = performance.now();
  if (k.state === 'running') {
    // Nach einer Unterbrechung meldet iOS manchmal „running“, aber die Uhr des Tons steht. Dann hilft nur anhalten und neu starten
    if (k.currentTime !== uhr || !seit) { uhr = k.currentTime; seit = jetzt; } else if (jetzt - seit > 1500) { seit = 0; k.suspend().then(() => k.resume()).catch(() => {}); } return k;
  }
  seit = 0; k.resume()?.catch?.(() => {});
  try { still ||= k.createBuffer(1, 1, 22050); const s = k.createBufferSource(); s.buffer = still; s.connect(k.destination); s.start(0); } catch { /* ohne stummen Anstoß weiter */ }      // ältere iPhones geben den Ton erst frei, wenn in der Berührung etwas abgespielt wird
  return k;
}
const ruf = () => { wecke(); };
export function lausche(ziel = globalThis) { for (const z of ZEICHEN) ziel.addEventListener(z, ruf, { capture: true, passive: true }); }
