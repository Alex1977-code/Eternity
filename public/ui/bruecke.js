// Brücke zur Android-App: Der WebView hat keine Sprachausgabe und kann keine Dateien ablegen, das übernimmt die Java-Seite.
// `java` ist das Objekt EternityBruecke, das MainActivity.java bereitstellt. Antworten kommen über melde(...) zurück.

// Was SpeechSynthesisUtterance im Browser ist
export class Ausspruch { constructor(text = '') { Object.assign(this, { text: String(text), lang: 'de-DE', voice: null, rate: 1, pitch: 1, volume: 1, onstart: null, onend: null, onerror: null }); } }

const klemme = (x, a, b) => Math.max(a, Math.min(b, Number.isFinite(+x) ? +x : 1));
// Bildet window.speechSynthesis so weit nach, wie ui/chor.js es braucht: Stimmen, Tonhöhe, Tempo, Lautstärke, onend, cancel
export class Sprachausgabe {
  constructor(java) { this.java = java; this.reihe = new Map(); this.nr = 0; this.laufend = 0; this.hoerer = new Set(); this.stimmen = []; this.paused = false; this.onvoiceschanged = null; this.stimmenHolen(); }
  get speaking() { return this.laufend > 0; }
  get pending() { return this.reihe.size > (this.laufend ? 1 : 0); }
  stimmenHolen() {
    let l = []; try { l = JSON.parse(this.java.stimmen() || '[]'); } catch { /* noch nicht bereit */ }
    // Android nennt seine Stimmen „de-de-x-nfh-local“. Im Menü steht besser etwas Lesbares.
    this.stimmen = l.map((s, i) => ({ name: `Stimme ${i + 1}`, voiceURI: s.name, lang: s.lang || 'de-DE', localService: true, default: i === 0 }));
  }
  getVoices() { return this.stimmen.slice(); }
  addEventListener(art, f) { if (art === 'voiceschanged') this.hoerer.add(f); }
  removeEventListener(art, f) { this.hoerer.delete(f); }
  speak(u) {
    const id = ++this.nr; this.reihe.set(id, u);
    this.java.sprich(id, String(u.text).slice(0, 3900), u.voice?.voiceURI || '', klemme(u.pitch, 0.3, 2), klemme(u.rate, 0.3, 3), klemme(u.volume, 0, 1));
  }
  cancel() { const alt = [...this.reihe.values()]; this.reihe.clear(); this.laufend = 0; this.java.stille(); if (alt.length) queueMicrotask(() => { for (const u of alt) u.onerror?.({ type: 'error', error: 'canceled', utterance: u }); }); }
  pause() { /* Android kann nicht anhalten */ }
  resume() { /* siehe pause */ }
  // Von der Java-Seite: start, ende, fehler oder stimmen
  melde(art, id) {
    if (art === 'stimmen') { this.stimmenHolen(); const e = { type: 'voiceschanged' }; this.onvoiceschanged?.(e); for (const f of this.hoerer) f(e); return; }
    const u = this.reihe.get(+id); if (!u) return;                                // abgebrochen, die Meldung kommt zu spät
    if (art === 'start') { this.laufend = +id; u.onstart?.({ type: 'start', utterance: u }); return; }
    this.reihe.delete(+id); if (this.laufend === +id) this.laufend = 0;
    if (art === 'ende') u.onend?.({ type: 'end', utterance: u }); else u.onerror?.({ type: 'error', error: 'synthesis-failed', utterance: u });
  }
}

// Eine Datei stückweise hinüberreichen, denn ein Spielstand kann viele Megabyte groß sein. Danach fragt Android, wohin damit.
const STUECK = 3 * 131072;      // durch 3 teilbar, damit sich die Base64-Stücke aneinanderreihen lassen
export async function gibDatei(java, blob, name) {
  if (!java.dateiAnfang(name, blob.type || 'application/octet-stream')) throw new Error('Datei lässt sich nicht anlegen');
  for (let o = 0; o < blob.size; o += STUECK) {
    const d = new Uint8Array(await blob.slice(o, o + STUECK).arrayBuffer()); let t = ''; for (let i = 0; i < d.length; i += 8192) t += String.fromCharCode.apply(null, d.subarray(i, i + 8192));
    if (!java.dateiTeil(btoa(t))) throw new Error('Datei lässt sich nicht schreiben');
  }
  java.dateiEnde();
}

// Schaltet Links mit „download“ auf die Brücke um. So bleibt der Knopf „Als Datei sichern“ in haupt.js, wie er ist.
export function dateienUeber(gib, fenster = window) {
  const alt = fenster.HTMLAnchorElement.prototype.click;
  fenster.HTMLAnchorElement.prototype.click = function () {
    if (!this.hasAttribute('download') || !this.href.startsWith('blob:')) return alt.call(this);
    const name = this.download || 'eternity.json'; fenster.fetch(this.href).then((r) => r.blob()).then((b) => gib(b, name, () => alt.call(this)));
  };
}
