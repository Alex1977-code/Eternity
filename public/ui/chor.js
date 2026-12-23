// Die Andacht zum Hören und Lesen: göttliche Melodie, singender Chor, Sprechchor und Textzeile.
// Alles entsteht live mit WebAudio (keine Tondateien) und hängt an der Summe von ton.js (Lautstärke und Ton-aus gelten).
// Die Musik ist eigens für dieses Spiel komponiert. Zufall nur in Ton und Oberfläche (hier eigene, wiederholbare Streuung).
import { anbetung, zeitplan, gewicht, schlagZeit, SCHLAG } from '../sim/anbetung.js';
import { NACHKLANG } from '../sim/volk.js';

const klemme = (x, a, b) => (x < a ? a : x > b ? b : x);
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const prng = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------- Komposition ----------
export const SKALEN = { dur: [0, 2, 4, 5, 7, 9, 11], dorisch: [0, 2, 3, 5, 7, 9, 10], moll: [0, 2, 3, 5, 7, 8, 10], penta: [0, 2, 4, 7, 9] };
export const WURZELN = [50, 55, 57, 53, 48, 52];            // D G A F C E: je Volk eine Tonart
const grad = (s, d) => { const l = SKALEN[s], n = l.length, o = Math.floor(d / n); return l[((d % n) + n) % n] + 12 * o; };
// Der Ruf: Grundton, Sprung zur Sexte, Schritt zur Quinte, hinauf zur Oktave. Dann sinkt die Linie über vi, IV, V zurück nach Hause.
export const THEMA = [[[0, 1.5], [5, 0.5], [4, 1], [7, 1]], [[9, 1.5], [8, 0.5], [7, 1], [5, 1]], [[5, 1], [7, 1], [9, 1.5], [8, 0.5]], [[8, 1], [6, 1], [4, 1], [6, 1]], [[7, 1.5], [4, 0.5], [7, 2]]];
export const FOLGE = [0, 5, 3, 4, 0];
export const tonart = (v, laune) => ({ wurzel: WURZELN[(v.id | 0) % WURZELN.length], modus: laune > 0.1 ? 'dur' : laune > -0.25 ? 'dorisch' : 'moll' });
// Was spielt in welcher Zeit? 0 Stamm, 1 Dorf, 2 Antike, 3 Mittelalter, 4 Industrie (Orchester), 5 Moderne (E-Piano, Gitarrenarpeggio, elektrische Flächen), 6 Raumfahrt (weite Synthesizer mit Echo), 7 Hochzivilisation (Glas)
export const REZEPT = [
  { lead: 'floete', arp: null, pad: 'summ', trommel: 2, skala: 'penta' }, { lead: 'floete', arp: 'leier', pad: 'summ', trommel: 1, skala: 'penta' }, { lead: 'leier', arp: 'leier', pad: 'summ', aulos: true },
  { lead: 'harfe', arp: 'harfe', pad: 'orgel', glocke: true }, { lead: 'harfe', arp: 'harfe', pad: 'streicher', horn: 0.7, glocke: true, pauke: true, orgel: 0.5 },
  { lead: 'epiano', arp: 'gitarre', pad: 'elektro', glocke: true, pauke: true, bass: 0.14 }, { lead: 'synth', arp: 'puls', pad: 'weit', glocke: true, pauke: true, bass: 0.16, echo: true },
  { lead: 'glas', arp: 'glas', pad: 'glas', glocke: true },
];
// Die Töne als Daten: t in Sekunden ab Beginn, m MIDI-Ton, rolle melodie | arpeggio | akkord | bass | glocke
export function komponiere(p) {
  const beat = p.beat, rez = REZEPT[klemme(p.stufe | 0, 0, 7)], modus = p.modus, w = p.wurzel, ms = rez.skala || modus, noten = [], var_ = p.variante | 0, start = p.start ?? beat;
  const terz = (d) => (modus === 'moll' && d === 4 ? 1 : 0), ak = (d) => [0, 2, 4].map((q) => grad(modus, d + q) + (q === 2 ? terz(d) : 0));
  // Lang: Der Schlusstakt soll mit seinem langen Akkord und dem Ausklang ganz in die Andacht passen (Ende vor dem Ausblenden). Reicht die Zeit nicht für alle fünf Takte, entfällt zuerst der dritte.
  const platz = p.dauer ? Math.floor((p.dauer - start - 6.2 * beat - 0.5) / (4 * beat)) : 4, bars = p.kurz ? [0, 3, 4] : platz >= 4 ? [0, 1, 2, 3, 4] : platz === 3 ? [0, 1, 3, 4] : platz === 2 ? [0, 3, 4] : [3, 4];
  bars.forEach((b, bi) => {
    const t0 = start + bi * 4 * beat, d = FOLGE[b], c = ak(d), letzt = b === 4;
    // Melodie
    let t = t0; for (const [g, l] of THEMA[b]) { noten.push({ t, m: w + 12 + grad(ms, g), dauer: l * beat * (letzt && l >= 2 ? 1.35 : 0.96), rolle: 'melodie', bar: b }); if (g === THEMA[b][0][0] || letzt) noten.push({ t, m: w + 24 + grad(ms, g), dauer: l * beat * 2.2, rolle: 'glocke', bar: b }); t += l * beat; }
    // Begleitung: gebrochener Akkord in Achteln, je Wiederholung anders
    const muster = [[0, 2, 1, 2, 0, 2, 1, 2], [0, 1, 2, 1, 2, 1, 0, 1], [0, 2, 3, 2, 1, 2, 3, 2]][var_ % 3], hoch = [c[0], c[1], c[2], c[0] + 12];
    muster.forEach((k, i) => { if (rez.arp && (i % 2 === 0 || var_ % 3 === 1)) noten.push({ t: t0 + i * 0.5 * beat, m: w + hoch[k], dauer: 1.1 * beat, rolle: 'arpeggio', bar: b }); });
    noten.push({ t: t0, m: w + c[0] - 12, dauer: 4 * beat, rolle: 'bass', bar: b }, { t: t0, m: w + c[0] + 12 - 12 + 12, dauer: 4 * beat + (letzt ? 2.2 * beat : 0), rolle: 'akkord', bar: b, ton: [c[0], c[1], c[2]].map((x) => w + x) });
  });
  // sanfte Einleitung: aufsteigender Harfenlauf auf dem Grundakkord
  if (!p.kurz) [0, 2, 4, 7, 9, 11].forEach((g, i) => noten.push({ t: i * Math.max(0.1, (start - 0.45) / 6), m: w + grad(modus, g) - 12 + 12, dauer: 1.4 * beat, rolle: 'einleitung', bar: -1 }));
  return { noten: noten.sort((a, b) => a.t - b.t), ende: start + bars.length * 4 * beat + 1.2 * beat, takte: bars.length };
}

// ---------- Stimmen: Formanten [Hz, dB, Bandbreite] ----------
const F = (a, b, c, d, e) => [a, b, c, d, e];
const BASIS = {
  sopran: { a: F([800, 0, 80], [1150, -6, 90], [2900, -32, 120], [3900, -20, 130], [4950, -50, 140]), e: F([350, 0, 60], [2000, -20, 100], [2800, -15, 120], [3600, -40, 150], [4950, -56, 200]), i: F([270, 0, 60], [2140, -12, 90], [2950, -26, 100], [3900, -26, 120], [4950, -44, 120]), o: F([450, 0, 70], [800, -11, 80], [2830, -22, 100], [3800, -22, 130], [4950, -50, 135]), u: F([325, 0, 50], [700, -16, 60], [2700, -35, 170], [3800, -40, 180], [4950, -60, 200]) },
  alt: { a: F([800, 0, 80], [1150, -4, 90], [2800, -20, 120], [3500, -36, 130], [4950, -60, 140]), e: F([400, 0, 60], [1600, -24, 80], [2700, -30, 120], [3300, -35, 150], [4950, -60, 200]), i: F([350, 0, 50], [1700, -20, 100], [2700, -30, 120], [3700, -36, 150], [4950, -60, 200]), o: F([450, 0, 70], [800, -9, 80], [2830, -16, 100], [3500, -28, 130], [4950, -55, 135]), u: F([325, 0, 50], [700, -12, 60], [2530, -30, 170], [3500, -40, 180], [4950, -64, 200]) },
  tenor: { a: F([650, 0, 80], [1080, -6, 90], [2650, -7, 120], [2900, -8, 130], [3250, -22, 140]), e: F([400, 0, 70], [1700, -14, 80], [2600, -12, 100], [3200, -14, 120], [3580, -20, 120]), i: F([290, 0, 40], [1870, -15, 90], [2800, -18, 100], [3250, -20, 120], [3540, -30, 120]), o: F([400, 0, 40], [800, -10, 80], [2600, -12, 100], [2800, -12, 120], [3000, -26, 120]), u: F([350, 0, 40], [600, -20, 60], [2700, -17, 100], [2900, -14, 120], [3300, -26, 120]) },
  bass: { a: F([600, 0, 60], [1040, -7, 70], [2250, -9, 110], [2450, -9, 120], [2750, -20, 130]), e: F([400, 0, 40], [1620, -12, 80], [2400, -9, 100], [2800, -12, 120], [3100, -18, 120]), i: F([250, 0, 60], [1750, -30, 90], [2600, -16, 100], [3050, -22, 120], [3340, -28, 120]), o: F([400, 0, 40], [750, -11, 80], [2400, -21, 100], [2600, -20, 120], [2900, -40, 120]), u: F([350, 0, 40], [600, -20, 80], [2400, -32, 100], [2675, -28, 120], [2950, -36, 120]) },
};
const mixF = (a, b, t) => a.map((x, i) => x.map((v, k) => v + (b[i][k] - v) * t));
// Stimmlagen: Männer (bass, tenor), Frauen (alt, sopran), Kinder (sopran, höher und heller)
export const LAGEN = { bass: { form: 'bass', mitte: 44, hell: 1 }, tenor: { form: 'tenor', mitte: 53, hell: 1 }, alt: { form: 'alt', mitte: 62, hell: 1 }, sopran: { form: 'sopran', mitte: 69, hell: 1 }, kind: { form: 'sopran', mitte: 76, hell: 1.13 } };
export function vokalFormanten(lage, vok) {
  const L = LAGEN[lage] || LAGEN.tenor, b = BASIS[L.form], h = L.hell;
  const f = vok === 'ä' ? mixF(b.a, b.e, 0.55) : vok === 'ö' ? mixF(b.o, b.e, 0.45) : vok === 'ü' ? mixF(b.u, b.i, 0.5) : vok === 'ə' ? mixF(b.e, b.a, 0.5) : b[vok] || b.a;
  return f.map(([hz, db, bw]) => [hz * h, db, bw * h]);
}
// Ein Vokal des Textes (a e i o u ä ö ü ei au eu ə) wird zu Anfangs- und Endvokal; Zwielaute gleiten
export const vokalPaar = (v) => (v === 'ei' ? ['a', 'i'] : v === 'au' ? ['a', 'u'] : v === 'eu' ? ['o', 'ü'] : [v, null]);
const KONS = (s, hinten) => { const m = hinten ? /(sch|ch|pf|ts|[ptkbdgszfhxß])$/.exec(s) : /^(sch|ch|pf|[ptkbdgszfvhxßc])/.exec(s); return m ? m[1] : ''; };

// ---------- Die Szene: ein Auftritt ----------
export function hallImpuls(c, sek = 2.1, seed = 7) {      // feierlich, aber kein Kirchenschiff
  const n = Math.floor(c.sampleRate * sek), ir = c.createBuffer(2, n, c.sampleRate), r = prng(seed);
  for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); let tp = 0; for (let i = 0; i < n; i++) { const x = i / n, hell = 0.55 * (1 - x) ** 2 + 0.06; tp += hell * ((r() * 2 - 1) - tp); d[i] = tp * Math.exp(-x * 6.2) * (i < 900 ? i / 900 : 1) * 1.6; } }
  return ir;
}
export class Szene {
  // p: { stufe, wurzel, modus, beat, variante, kurz, zeilen (Zeitplan), stimmen, pegel (0..1), hall (AudioBuffer), nurMelodie, seed }
  constructor(c, ziel, p) {
    this.c = c; this.p = p; this.lebend = []; this.ereignisse = []; this.rnd = prng(p.seed || 11); this.rez = REZEPT[klemme(p.stufe | 0, 0, 7)];
    this.fade = c.createGain(); this.fade.gain.value = 1; this.fade.connect(ziel);
    this.bus = c.createGain(); this.bus.gain.value = p.pegel ?? 0;
    // Weicher Begrenzer: Die Summe kann nie übersteuern (Spitze höchstens 0,97), leise Töne bleiben unverändert
    { const pre = c.createGain(); pre.gain.value = 1 / 2.2; const sh = c.createWaveShaper(), cu = new Float32Array(4097); for (let i = 0; i < cu.length; i++) { const x = 2.2 * (i / 2048 - 1), b = Math.abs(x); cu[i] = Math.sign(x) * (b < 0.6 ? b : 0.6 + 0.37 * Math.tanh((b - 0.6) / 0.37)); } sh.curve = cu; sh.oversample = '2x'; this.bus.connect(pre).connect(sh).connect(this.fade); }                     // Lautstärke nach Entfernung
    this.sum = c.createGain(); this.sum.gain.value = 1.25; const t = c.createBiquadFilter(); t.type = 'lowshelf'; t.frequency.value = 220; t.gain.value = -2; this.sum.connect(t).connect(this.bus);
    this.chorBus = c.createGain(); this.chorBus.gain.value = p.nurMelodie ? 0 : 2; this.chorBus.connect(this.sum);
    if (p.hall) { const s = c.createGain(); s.gain.value = 0.55; this.sum.connect(s); let k = p.halle; if (k) k.disconnect(); else { k = c.createConvolver(); k.buffer = p.hall; } const w = c.createGain(); w.gain.value = 0.5; s.connect(k).connect(w).connect(this.bus); }
    this.rausch = c.createBuffer(1, c.sampleRate, c.sampleRate); { const d = this.rausch.getChannelData(0), r = prng(5); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; }
    this.orgelWelle = c.createPeriodicWave(new Float32Array(8), new Float32Array([0, 1, 0.5, 0.33, 0.28, 0.12, 0.1, 0.06]));
    if (this.rez.echo) { const dl = c.createDelay(2), fb = c.createGain(), lp = c.createBiquadFilter(); dl.delayTime.value = Math.min(1.9, (p.beat || 0.57) * 0.75); fb.gain.value = 0.42; lp.type = 'lowpass'; lp.frequency.value = 2200; this.echo = c.createGain(); this.echo.connect(dl); dl.connect(lp); lp.connect(fb).connect(dl); lp.connect(this.sum); }
    this.t0 = p.t0 ?? c.currentTime + 0.08;
    const mus = komponiere(p); this.musik = mus; this.ende = mus.ende;
    this.plane(mus); if (!p.nurMelodie && !p.ohneChor) this.planeChor();
    // sanftes Ein- und Ausblenden
    const e = Math.max(this.ende + 0.6, p.dauer || 0);
    this.fade.gain.setValueAtTime(0, this.t0); this.fade.gain.linearRampToValueAtTime(1, this.t0 + 1.4); this.fade.gain.setValueAtTime(1, this.t0 + e - 1.9); this.fade.gain.linearRampToValueAtTime(0, this.t0 + e);
    this.ereignisse.sort((a, b) => a.t - b.t); this.i = 0; this.gesamt = e;
  }
  setzePegel(x, tau = 0.25) { this.bus.gain.setTargetAtTime(x, Math.max(this.c.currentTime, this.t0 - 0.5), tau); }
  nach(t, f) { this.ereignisse.push({ t, f }); }
  // Alles, was bis jetzt (Sekunden ab Beginn) plus Vorlauf fällig ist, wird erzeugt: so entstehen die Knoten erst kurz vor dem Klang
  tick(rel, vor = 0.7) { const E = this.ereignisse; while (this.i < E.length && E[this.i].t <= rel + vor) E[this.i++].f(); }
  alles() { this.tick(1e9); }
  quelle(o, a, b) { o.start(a); o.stop(b); this.lebend.push(o); return o; }
  osz(typ, f, a, b) { const o = this.c.createOscillator(); o.type = typ; o.frequency.value = f; return this.quelle(o, a, b); }
  pan(x) { const p = this.c.createStereoPanner(); p.pan.value = x; return p; }
  huelle(t, hoch, an, ab, ziel) { const g = this.c.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hoch, t + an); g.gain.exponentialRampToValueAtTime(0.0002, t + ab); g.connect(ziel); return g; }
  sustain(t, d, hoch, an, ziel, aus = 0.5) { const g = this.c.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hoch, t + an); g.gain.setValueAtTime(hoch, t + Math.max(an, d - aus)); g.gain.linearRampToValueAtTime(0, t + d); g.connect(ziel); return g; }
  rauschen(t, d, typ, f, q, hoch, ziel, an = 0.01) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rausch; b.type = typ; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hoch, t + Math.min(an, d / 3)); g.gain.exponentialRampToValueAtTime(0.0002, t + d); s.connect(b).connect(g).connect(ziel); s.start(t, this.rnd() * 0.8, d + 0.02); this.lebend.push(s); }

  // ----- Instrumente (f in Hz, t absolut) -----
  harfe(t, f, a, d = 2.6, ziel = this.sum, pan = 0) { const pn = this.pan(pan); pn.connect(ziel); const e = this.huelle(t, a, 0.004, d, pn), p = e; this.osz('triangle', f, t, t + d + 0.05).connect(p); const h = this.c.createGain(); h.gain.value = 0.3; this.osz('sine', f * 2, t, t + d + 0.05).connect(h).connect(p); this.osz('sine', f * 3, t, t + 0.6).connect(this.huelle(t, a * 0.12, 0.003, 0.5, ziel)); }
  // Weicher Anschlag (24 ms) und ein Dreieck unter dem Sägezahn: kein Klicken mehr, die Leier ist dadurch rund 5 dB lauter und steht nicht mehr hinten
  leier(t, f, a, d = 1.3) { const e = this.huelle(t, a, 0.024, d, this.sum), l = this.c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 0.5; l.frequency.setValueAtTime(1900, t); l.frequency.exponentialRampToValueAtTime(650, t + d); l.connect(e); this.osz('sawtooth', f, t, t + d + 0.05).connect(l); const w = this.c.createGain(); w.gain.value = 0.9; this.osz('triangle', f, t, t + d + 0.05).connect(w).connect(l); }
  glocke(t, f, a, d = 4) { const e = this.huelle(t, a, 0.003, d, this.sum); for (const [r, g] of [[1, 1], [2.01, 0.45], [2.74, 0.3], [4.1, 0.12]]) { const k = this.c.createGain(); k.gain.value = g; this.osz('sine', f * r, t, t + d + 0.05).connect(k).connect(e); } }
  // Glas: sanfter Einsatz (22 ms) und kleiner Modulationsgrad beim Anschlag, dann erst öffnet sich der Klang. Das vermeidet die kurzen hellen Stöße des FM-Anschlags.
  glas(t, f, a, d = 3.2) { const c = this.c, e = this.huelle(t, a, 0.022, d, this.sum), m = this.osz('sine', f * 3.5, t, t + d + 0.05), mg = c.createGain(); mg.gain.setValueAtTime(f * 0.15, t); mg.gain.linearRampToValueAtTime(f * 1.3, t + 0.09); mg.gain.exponentialRampToValueAtTime(f * 0.1, t + d * 0.5); const o = this.osz('sine', f, t, t + d + 0.05); m.connect(mg).connect(o.frequency); o.connect(e); const o2 = this.osz('sine', f * 2, t, t + d + 0.05), k = c.createGain(); k.gain.value = 0.25; o2.connect(k).connect(e); }
  floete(t, f, a, d, hauch = 0.05) { const c = this.c, g = this.sustain(t, d, a, 0.07, this.sum, 0.12), v = this.osz('sine', 5.2, t, t + d + 0.05), vg = c.createGain(); vg.gain.value = 7; const o = this.osz('triangle', f, t, t + d + 0.05); v.connect(vg).connect(o.detune); o.connect(g); const o2 = this.osz('sine', f * 2, t, t + d + 0.05), k = c.createGain(); k.gain.value = 0.18; o2.connect(k).connect(g); this.rauschen(t, Math.min(d, 0.25), 'bandpass', f * 2.2, 1.5, hauch, this.sum, 0.035); }
  aulos(t, f, a, d) { const c = this.c, g = this.sustain(t, d, a, 0.06, this.sum, 0.1), l = c.createBiquadFilter(); l.type = 'bandpass'; l.frequency.value = Math.min(f * 3, 2600); l.Q.value = 1.1; l.connect(g); const o = this.osz('square', f, t, t + d + 0.05), q = this.osz('square', f * 1.004, t, t + d + 0.05); o.connect(l); q.connect(l); }
  horn(t, f, a, d) { const c = this.c, g = this.sustain(t, d, a, 0.28, this.sum, 0.35), l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 0.7; l.frequency.setValueAtTime(f * 1.6, t); l.frequency.linearRampToValueAtTime(f * 5.5, t + d * 0.45); l.frequency.linearRampToValueAtTime(f * 2.4, t + d); l.connect(g); this.osz('sawtooth', f, t, t + d + 0.05).connect(l); }
  orgel(t, f, a, d) { const g = this.sustain(t, d, a, 0.14, this.sum, 0.5), o = this.c.createOscillator(); o.setPeriodicWave(this.orgelWelle); o.frequency.value = f; this.quelle(o, t, t + d + 0.05); o.connect(g); }
  streicher(t, midis, a, d) {
    const c = this.c, g = this.sustain(t, d, a, Math.min(1.1, d * 0.35), this.sum, Math.min(1.2, d * 0.4)), l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 0.5; l.frequency.setValueAtTime(700, t); l.frequency.linearRampToValueAtTime(2300, t + d * 0.6); l.connect(g);
    for (const m of midis) for (const cent of [-9, 0, 8]) { const o = this.osz('sawtooth', mtof(m), t, t + d + 0.05); o.detune.value = cent; const k = c.createGain(); k.gain.value = 0.34; o.connect(k).connect(l); }
  }
  flaeche(t, midis, a, d) { const g = this.sustain(t, d, a, Math.min(1.3, d * 0.4), this.sum, Math.min(1.4, d * 0.4)); for (const m of midis) for (const cent of [-4, 4]) { const o = this.osz('sine', mtof(m), t, t + d + 0.05); o.detune.value = cent; const k = this.c.createGain(); k.gain.value = 0.4; o.connect(k).connect(g); } }
  trommel(t, a, tief = 1) { const c = this.c, o = this.osz('sine', 150 * tief, t, t + 0.4), g = this.huelle(t, a, 0.009, 0.32, this.sum); o.frequency.exponentialRampToValueAtTime(52 * tief, t + 0.2); o.connect(g); this.rauschen(t, 0.08, 'lowpass', 500, 0.6, a * 0.5, this.sum); }
  pauke(t, f, a) { const o = this.osz('sine', f * 1.3, t, t + 2.2), g = this.huelle(t, a, 0.006, 1.9, this.sum); o.frequency.exponentialRampToValueAtTime(f, t + 0.12); o.connect(g); this.rauschen(t, 0.05, 'lowpass', 700, 0.5, a * 0.4, this.sum); }

  // Moderne: E-Piano (leichte FM), gezupfte Gitarre, elektrische Fläche. Raumfahrt: Synthesizer mit Echo, perlende Pulse, weite Fläche. Alle mit sanftem Einsatz.
  epiano(t, f, a, d = 2.4) { const c = this.c, e = this.huelle(t, a, 0.012, d, this.sum), m = this.osz('sine', f, t, t + d + 0.05), mg = c.createGain(); mg.gain.setValueAtTime(f * 0.12, t); mg.gain.linearRampToValueAtTime(f * 0.8, t + 0.035); mg.gain.exponentialRampToValueAtTime(f * 0.04, t + 0.8); const o = this.osz('sine', f, t, t + d + 0.05); m.connect(mg).connect(o.frequency); o.connect(e); const k = this.osz('sine', f * 4, t, t + 0.4); k.connect(this.huelle(t, a * 0.05, 0.015, 0.35, this.sum)); }
  gitarre(t, f, a, d = 1.8, pan = 0) { const c = this.c, pn = this.pan(pan); pn.connect(this.sum); const e = this.huelle(t, a, 0.016, d, pn), l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 0.7; l.frequency.setValueAtTime(2200, t); l.frequency.exponentialRampToValueAtTime(520, t + 0.5); l.connect(e); for (const cent of [-4, 4]) { const o = this.osz('sawtooth', f, t, t + d + 0.05); o.detune.value = cent; const g = c.createGain(); g.gain.value = 0.5; o.connect(g).connect(l); } const b = this.osz('triangle', f * 0.5, t, t + d + 0.05), bg = c.createGain(); bg.gain.value = 0.35; b.connect(bg).connect(l); }
  elektro(t, midis, a, d) {
    const c = this.c, g = this.sustain(t, d, a, Math.min(1, d * 0.3), this.sum, Math.min(1.3, d * 0.4)), l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 2; l.frequency.setValueAtTime(600, t); l.frequency.linearRampToValueAtTime(2400, t + d * 0.55); l.frequency.linearRampToValueAtTime(1100, t + d); l.connect(g);
    const lfo = this.osz('sine', 0.35, t, t + d + 0.05), lg = c.createGain(); lg.gain.value = 240; lfo.connect(lg).connect(l.frequency);
    for (const m of midis) for (const [typ, cent] of [['sawtooth', -9], ['sawtooth', 9], ['square', 0]]) { const o = this.osz(typ, mtof(m), t, t + d + 0.05); o.detune.value = cent; const k = c.createGain(); k.gain.value = typ === 'square' ? 0.12 : 0.22; o.connect(k).connect(l); }
  }
  synth(t, f, a, d, pan = 0) { const c = this.c, pn = this.pan(pan); pn.connect(this.sum); const g = this.sustain(t, d, a, 0.08, pn, Math.min(0.5, d * 0.5)), v = this.osz('sine', 5.4, t, t + d + 0.05), vg = c.createGain(); vg.gain.value = 5; v.connect(vg); for (const cent of [-7, 7]) { const o = this.osz('triangle', f, t, t + d + 0.05); o.detune.value = cent; vg.connect(o.detune); o.connect(g); } const o2 = this.osz('sine', f * 2, t, t + d + 0.05), k = c.createGain(); k.gain.value = 0.2; o2.connect(k).connect(g); if (this.echo) { const s = c.createGain(); s.gain.value = 0.35; g.connect(s).connect(this.echo); } }
  puls(t, f, a, d = 0.9) { const c = this.c, e = this.huelle(t, a, 0.012, d, this.sum); this.osz('sine', f, t, t + d + 0.05).connect(e); const k = c.createGain(); k.gain.value = 0.3; this.osz('triangle', f * 2, t, t + d * 0.5).connect(k).connect(e); if (this.echo) { const s = c.createGain(); s.gain.value = 0.55; e.connect(s).connect(this.echo); } }
  weit(t, midis, a, d) {
    const c = this.c, g = this.sustain(t, d, a, Math.min(1.5, d * 0.45), this.sum, Math.min(1.6, d * 0.45)), l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 0.8; l.frequency.setValueAtTime(500, t); l.frequency.linearRampToValueAtTime(3000, t + d * 0.6); l.frequency.linearRampToValueAtTime(1500, t + d); l.connect(g);
    for (const m of midis) { for (const [cent, pan] of [[-13, -0.8], [0, 0], [13, 0.8]]) { const o = this.osz('sawtooth', mtof(m), t, t + d + 0.05); o.detune.value = cent; const k = c.createGain(); k.gain.value = 0.2; o.connect(k).connect(this.pan(pan)).connect(l); } const s = this.osz('sine', mtof(m + 12), t, t + d + 0.05), sg = c.createGain(); sg.gain.value = 0.14; s.connect(sg).connect(g); }
  }

  // ----- die Musik nach Rezept -----
  plane(mus) {
    const r = this.rez, T = this.t0, L = this.p.nurMelodie === 'harfe' ? { ...r, lead: 'harfe', arp: null, horn: 0, pad: 'keine', glocke: false, pauke: false, trommel: 0, orgel: 0, aulos: false } : r, beat = this.p.beat, stufe = this.p.stufe | 0;
    for (const n of this.p.nurMelodie ? mus.noten.filter((q) => q.rolle === 'melodie') : mus.noten) {
      const t = T + n.t, f = mtof(n.m), hoch = n.m > 84 ? 0.7 : 1;
      if (n.rolle === 'melodie') this.nach(n.t, () => { if (L.lead === 'harfe') this.harfe(t, f, 0.2, 2.6, this.sum, 0.08); else if (L.lead === 'leier') { this.leier(t, f, 0.16); if (L.aulos && n.bar >= 2) this.aulos(t, f, 0.05, n.dauer); } else if (L.lead === 'floete') this.floete(t, f, 0.14, n.dauer, stufe === 0 ? 0.09 : 0.04); else if (L.lead === 'glas') this.glas(t, f, 0.12, 3.4); else if (L.lead === 'epiano') this.epiano(t, f, 0.15); else if (L.lead === 'synth') this.synth(t, f, 0.1, n.dauer + 0.5, ((n.bar % 3) - 1) * 0.25); if (L.horn && n.bar >= 2) this.horn(t, f / 2, 0.075 * L.horn, n.dauer); });
      else if (n.rolle === 'glocke' && L.glocke) this.nach(n.t, () => this.glocke(t, f, (stufe === 7 ? 0.05 : 0.045) * hoch, 3.4));
      else if (n.rolle === 'arpeggio' && L.arp) this.nach(n.t, () => { const a = n.m > 76 ? 0.07 : 0.1; if (L.arp === 'harfe') this.harfe(t, f, a, 2, this.sum, ((n.m * 7) % 5 - 2) * 0.2); else if (L.arp === 'leier') this.leier(t, f, a * 0.8, 1); else if (L.arp === 'gitarre') this.gitarre(t, f, a * 0.8, 1.8, ((n.m * 7) % 5 - 2) * 0.16); else if (L.arp === 'puls') this.puls(t, f * 2, a * 0.42); else this.glas(t, f * 2, 0.045, 2.6); });
      else if (n.rolle === 'akkord') this.nach(n.t, () => {
        const d = n.dauer + 0.5;
        if (L.pad === 'summ') this.hum(t, n.ton, d, stufe < 3 ? 0.07 : 0.04); else if (L.pad === 'streicher') { this.streicher(t, [...n.ton.map((m) => m + 12)], 0.034, d); this.streicher(t, [n.ton[0], n.ton[2]], 0.015, d); } else if (L.pad === 'orgel') { for (const m of [n.ton[0] - 12, n.ton[0], n.ton[2], n.ton[1] + 12]) this.orgel(t, mtof(m), 0.045, d); } else if (L.pad === 'glas') this.flaeche(t, [n.ton[0], n.ton[1] + 12, n.ton[2] + 12, n.ton[0] + 24], 0.04, d); else if (L.pad === 'elektro') this.elektro(t, [n.ton[0], n.ton[1], n.ton[2] + 12], 0.028, d); else if (L.pad === 'weit') this.weit(t, [n.ton[0], n.ton[2], n.ton[1] + 12], 0.02, d);
        if (L.orgel) for (const m of [n.ton[0] - 12, n.ton[2] - 12]) this.orgel(t, mtof(m), 0.04 * L.orgel, d);
      });
      else if (n.rolle === 'bass') this.nach(n.t, () => { if (L.pad === 'summ' && stufe < 3) return; const g = this.sustain(t, n.dauer + 0.3, L.bass ?? (stufe >= 4 ? 0.12 : 0.07), 0.2, this.sum, 0.4); this.osz('sine', mtof(n.m), t, t + n.dauer + 0.4).connect(g); });
      else if (n.rolle === 'einleitung' && stufe >= 1) this.nach(n.t, () => { if (L.arp === 'leier') this.leier(t, f, 0.06); else if (L.arp === 'glas') this.glas(t, f * 2, 0.04); else if (L.arp === 'gitarre') this.gitarre(t, f, 0.06, 2.2); else if (L.arp === 'puls') this.puls(t, f * 2, 0.04, 1.4); else this.harfe(t, f, 0.07 + n.t * 0.03, 2.8); });
    }
    // Schläge: Stamm und Dorf mit Trommel, Orchester mit Pauke
    const bars = mus.takte, st0 = this.p.start ?? beat;
    if (L.trommel) for (let i = 0; i < bars * 4; i++) { const tt = st0 + i * beat; if (i % 2 === 0 || L.trommel === 2) this.nach(tt, () => this.trommel(T + tt, (i % 4 === 0 ? 0.3 : 0.17) * (L.trommel === 1 ? 0.7 : 1), i % 8 === 4 ? 0.8 : 1)); }
    if (L.pauke) { const w = mtof(this.p.wurzel - 12); for (const [q, f, a] of [[0, 1, 0.36], [bars * 4 - 4, 1, 0.3], [bars * 4, 1.5, 0.42]]) this.nach(st0 + q * beat, () => this.pauke(T + st0 + q * beat, w * f, a)); }
    if (L.glocke && stufe >= 3) this.nach(0.02, () => this.glocke(T + 0.02, mtof(this.p.wurzel + 24), 0.07, 5));
  }

  // ----- Chor -----
  planeChor() {
    const c = this.c, p = this.p, n = klemme(p.stimmen | 0, 3, 10), ARTEN = ['tenor', 'sopran', 'bass', 'alt', 'kind', 'bass', 'sopran', 'tenor', 'alt', 'kind'], stimmen = [];
    for (let i = 0; i < n; i++) {
      const lage = ARTEN[i], o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = (this.rnd() - 0.5) * 24; o.frequency.value = mtof(LAGEN[lage].mitte);
      const lfo = this.osz('sine', 4.9 + this.rnd() * 1.2, this.t0, this.t0 + this.gesamtGrob()), lg = c.createGain(); lg.gain.value = lage === 'kind' ? 9 : 16; lfo.connect(lg).connect(o.detune);
      const mix = c.createGain(), gate = c.createGain(); gate.gain.value = 0; const pn = this.pan(((i % 5) - 2) * 0.28 + (this.rnd() - 0.5) * 0.1); const fl = [];
      for (let k = 0; k < 4; k++) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 500 * (k + 1); b.Q.value = 8; const g = c.createGain(); g.gain.value = 0; o.connect(b); b.connect(g).connect(mix); fl.push({ b, g }); }
      mix.connect(gate).connect(pn).connect(this.chorBus); this.quelle(o, this.t0, this.t0 + this.gesamtGrob()); stimmen.push({ lage, o, gate, fl, i });
    }
    this.stimmen = stimmen;
    const w = p.wurzel, modus = p.modus, beat = p.beat, start = p.start ?? beat;
    this.akkordBei = (t) => { const b = klemme(Math.floor((t - start) / (4 * beat)), 0, 4), d = FOLGE[b]; return [0, 2, 4].map((q) => w + grad(modus, d + q) + (q === 2 && modus === 'moll' && d === 4 ? 1 : 0)); };
    // Summen unter der Einleitung (bei Stamm und Dorf durchgehend, siehe plane)
    if ((p.stufe | 0) >= 3) this.nach(0.2, () => this.hum(this.t0 + 0.2, this.akkordBei(start), Math.max(1.5, start - 0.2 + 2 * beat), 0.03));
    for (const z of p.zeilen || []) {
      const sil = z.teile.filter((x) => x.silbe), ws = sil.map((s, i) => gewicht(s, i === sil.length - 1)), tot = ws.reduce((a, b) => a + b, 0) || 1, chor = z.wer === 'chor';
      let tt = z.ab, schritt0 = 0; const sing = chor ? stimmen : stimmen.slice(0, 2);
      sil.forEach((s, k) => {
        const d = z.dauer * ws[k] / tot, ab = tt, ende = k === sil.length - 1; tt += d; const lau = (chor ? 0.1 : 0.12) * (s.betont ? 1 : 0.8) * (s.letzte && z.schluss && ende ? 1.25 : 1) * klemme(0.55 + 0.45 * Math.sqrt(n / 8), 0.5, 1), up = s.betont ? ++schritt0 : schritt0;
        this.nach(ab - 0.05, () => {
          const ton = this.akkordBei(ab), [v1, v2] = vokalPaar(s.vokal);
          sing.forEach((st, j) => { const m = z.schluss && ende ? this.waehleTon(st, [ton[0]], 0) : this.waehleTon(st, ton, j * 2 + up % 4); this.silbe(st, this.t0 + ab, d, m, v1, v2, lau * (j % 2 ? 0.85 : 1), false); });
          const an = KONS(s.an.toLowerCase(), false), ae = KONS(s.ab.toLowerCase(), true); if (an) this.konsonant(this.t0 + ab - 0.03, an, lau * (chor ? 1.4 : 0.9)); if (ae && s.letzte) this.konsonant(this.t0 + ab + d * 0.9, ae, lau * 0.9);
        });
      });
    }
  }
  // Ein Akkordton in der Lage der Stimme
  waehleTon(st, ton, idx) { const pcs = ton.map((m) => ((m % 12) + 12) % 12), kand = [], mi = LAGEN[st.lage].mitte; for (let m = mi - 7; m <= mi + 9; m++) if (pcs.includes(((m % 12) + 12) % 12)) kand.push(m); return kand[((idx % kand.length) + kand.length) % kand.length]; }
  hum(t, ton, d, laut) { if (!this.stimmen) return; this.stimmen.slice(0, 6).forEach((st, i) => this.silbe(st, t, d, this.waehleTon(st, ton, i * 2), 'u', null, laut, true)); }
  gesamtGrob() { return Math.max(this.ende, this.p.dauer || 0) + 1.5; }
  // Eine Silbe: Grundton, Vokal (mit Gleiten bei Zwielauten), Hüllkurve
  silbe(st, t, d, midi, v1, v2, laut, lang) {
    const f = mtof(midi), A = vokalFormanten(st.lage, v1), tc = 0.03;
    st.o.frequency.setTargetAtTime(f, Math.max(this.c.currentTime, t - 0.03), 0.03);
    const setze = (F, zeit, tau) => F.slice(0, 4).forEach(([hz, db, bw], k) => { st.fl[k].b.frequency.setTargetAtTime(hz, zeit, tau); st.fl[k].b.Q.setTargetAtTime(hz / bw, zeit, tau); st.fl[k].g.gain.setTargetAtTime(10 ** (db / 20) * 1.3, zeit, tau); });
    const jetzt = this.c.currentTime; setze(A, Math.max(jetzt, t - 0.03), tc); if (v2) setze(vokalFormanten(st.lage, v2), Math.max(jetzt, t + d * 0.45), 0.07);
    const g = st.gate.gain, ein = Math.max(jetzt, t), aus = ein + d * (lang ? 0.7 : 0.82);
    g.setTargetAtTime(laut, ein, lang ? 0.4 : 0.035); g.setTargetAtTime(0.0001, aus, lang ? 0.5 : 0.05);
  }
  // Mitlaute: nur ein weicher Hauch bei Zischlauten. Kurze Rauschstöße für p, t und k klangen als Knistern; die Worte liefert die Sprachausgabe.
  konsonant(t, k, laut) {
    const f = { s: 3400, ß: 3400, z: 3400, x: 3400, sch: 2300, ch: 2600, f: 2000, v: 2000, h: 1100 }[k]; if (!f) return;
    const c = this.c, d = 0.2, q = c.createBufferSource(), b = c.createBiquadFilter(), l = c.createBiquadFilter(), g = c.createGain(); q.buffer = this.rausch; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 0.6; l.type = 'lowpass'; l.frequency.value = 4200;
    g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut * 0.05, t + 0.07); g.gain.linearRampToValueAtTime(0, t + d); q.connect(b).connect(l).connect(g).connect(this.chorBus); q.start(t, this.rnd() * 0.7, d + 0.02); this.lebend.push(q);
  }
  // Sauber beenden: Lautstärke in 0,3 s auf null, dann alles stoppen und lösen
  beende(schnell = true) {
    const c = this.c, jetzt = c.currentTime, d = schnell ? 0.3 : 1.2; this.fade.gain.cancelScheduledValues(jetzt); this.fade.gain.setValueAtTime(Math.max(this.fade.gain.value, 0.0001), jetzt); this.fade.gain.exponentialRampToValueAtTime(0.0001, jetzt + d);
    this.i = this.ereignisse.length; const stopp = jetzt + d + 0.05;
    for (const o of this.lebend) { try { o.stop(stopp); } catch { /* war schon beendet */ } }
    setTimeout(() => { try { this.fade.disconnect(); } catch { /* ok */ } }, (d + 0.2) * 1000);
  }
}

// ---------- Messung mit Offline-Rendering (Tests, ohne Oberfläche) ----------
export async function rendere(OfflineCtx, p, sek = 18, rate = 32000) {
  const c = new OfflineCtx(2, Math.floor(sek * rate), rate), hall = hallImpuls(c);
  const s = new Szene(c, c.destination, { pegel: 1, ...p, hall: p.hall === false ? null : hall, t0: 0 }); s.alles();
  const t0 = performance.now(), buf = await c.startRendering(); return { buf, s, ms: performance.now() - t0 };
}

// ---------- Der Chor in der Welt ----------
const TAKT = 10;
export const ABSTAND = (d) => (d < 120 ? Math.exp(-d / 55) : Math.exp(-120 / 55) * Math.exp(-(d - 120) / 90));      // 1 nah, ab 120 nur noch ein Hauch
export class Chor {
  constructor(ton) {
    this.ton = ton; ton.chorDa = true; this.szene = null; this.sim = null; this.gespielt = new Map(); this.letzte = new Map(); this.duck = 1; this.zeile = null; this.sprichtSelbst = false; this.sprechUhr = 0;
    this.el = typeof document !== 'undefined' ? document.getElementById('chorzeile') : null; this.stimmen = []; this.melden = null;
    const s = typeof localStorage !== 'undefined' ? localStorage.getItem('eternity-chor') : null; this.gewaehlt = s === 'an' ? true : s === 'aus' ? false : null;
    if (typeof speechSynthesis !== 'undefined') { this.sprachKI = speechSynthesis; const f = () => { this.stimmenSuchen(); this.melden?.(); }; f(); speechSynthesis.addEventListener?.('voiceschanged', f); }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) this.abbrechen(); });
  }
  stimmenSuchen() {
    const alle = (this.sprachKI?.getVoices?.() || []).filter((v) => /^de([-_]|$)/i.test(v.lang)), lokal = alle.filter((v) => v.localService);
    this.alleStimmen = alle; this.lokalStimmen = lokal; this.stimmen = (lokal.length ? lokal : alle).slice().sort((a, b) => (/natural|neural|online/i.test(a.name) ? 1 : 0) - (/natural|neural|online/i.test(b.name) ? 1 : 0) || a.name.localeCompare(b.name));
  }
  // Sprachausgabe: erst nach Wahl; ohne Wahl nur, wenn es eine lokale deutsche Stimme gibt
  get sprache() { return !!this.sprachKI && this.stimmen.length > 0 && (this.gewaehlt ?? (this.lokalStimmen?.length > 0)); }
  schalteSprache(an) { this.gewaehlt = !!an; localStorage.setItem('eternity-chor', an ? 'an' : 'aus'); if (!an) this.stumm(); return this.sprache; }
  info() {
    if (!this.sprachKI) return 'Dein Browser hat keine Sprachausgabe. Der Chor singt, der Text erscheint im Bild.';
    if (!this.stimmen.length) return 'Keine deutsche Stimme gefunden. Der Chor singt, der Text erscheint im Bild.';
    if (!this.lokalStimmen.length) return `Nur Netzstimmen vorhanden (${this.stimmen[0].name}). Sie schicken den Text an den Anbieter der Stimme und sind deshalb standardmäßig aus.`;
    return `Gesprochen von ${this.lokalStimmen.slice(0, 2).map((v) => v.name).join(' und ')}, auf deinem Gerät erzeugt.`;
  }
  stumm() { if (this.sprichtSelbst) { try { this.sprachKI.cancel(); } catch { /* egal */ } this.sprichtSelbst = false; } }
  abbrechen() {
    if (this.szene) { this.szene.beende(true); this.szene = null; }
    this.stumm(); this.plan = null; this.zeile = null; this.verberge();
  }
  verberge() { if (this.el && !this.el.hidden) { this.el.hidden = true; this.el.replaceChildren(); this.el.dataset.nr = ''; } this.zeileNr = -1; }
  blase() { const z = this.plan && this.jetzt !== undefined ? this.plan.zeilen[this.zeileNr] : null; return z && z.wer === 'chor' && this.jetzt - z.ab < 3 ? `„${z.text}“` : null; }
  // w: { sim, laeuft, tempo, kam {x,y,z}, boden(x,z), zeit, fern, kurz }
  bild(dt, w) {
    const ton = this.ton, u = ton.uhr, tempo = w.tempo || 0;
    if (this.szene || this.plan) {
      const v = this.volk;
      const aus = !w.laeuft || w.sim !== this.sim || !tempo || !v || !(v.andacht > 0 || v.nachklang > 0) || v.andachtNr !== this.nr || (tempo > 2.2 && !this.kurz);
      if (aus) { const natuerlich = w.laeuft && w.sim === this.sim && tempo && this.volk && !(this.volk.andacht > 0 || this.volk.nachklang > 0); if (natuerlich && this.szene) { this.szene.beende(false); this.szene = null; } this.abbrechen(); }
    }
    // Den Hall einzurichten dauert gut 30 ms: einmal für zwei Räume, die sich abwechseln (der Nachklang des vorigen Auftritts bleibt ungestört)
    if (ton.c && !this.hall) { this.hall = hallImpuls(ton.c); this.hallen = [0, 1].map(() => { const k = ton.c.createConvolver(); k.buffer = this.hall; return k; }); }
    if (!this.plan && !this.szene && w.laeuft && tempo > 0) this.suche(w);
    // Abstand, Pegel und Ducken
    let ziel = 1;
    if (this.plan) {
      const a = this.volk.altar, k = w.kam, d = Math.hypot(k.x - a.x, k.y - w.boden(a.x, a.z), k.z - a.z), g = ABSTAND(d); this.dist = d;
      if (d > 330 || w.fern) { this.abbrechen(); } else {
        const crowd = klemme(0.55 + 0.45 * Math.sqrt(this.betende(w.sim) / 10), 0.4, 1);
        if (this.szene) { this.szene.setzePegel(g * crowd * (ton.an ? 1 : 0) * (1 - 0.72 * (ton.rede || 0)), 0.18); this.szene.tick(this.uhr()); }
        ziel = 1 - 0.55 * klemme(g * 1.6, 0, 1); u.stimme = Math.max(u.stimme, 2);                       // altes Gesang-Muster schweigt
        this.zeigeText(w, g);
      }
    }
    this.duck += (ziel - this.duck) * Math.min(1, dt * 2.5); ton.duck = this.duck;
  }
  uhr() { return (performance.now() - this.start) / 1000; }
  betende(sim) { const v = this.volk; if (!v) return 8; if (this.zaehlUhr === undefined || performance.now() - this.zaehlUhr > 1000) { this.zaehlUhr = performance.now(); let n = 0; for (const x of sim.wesen) if (x.volk === v.id && (x.betet || x.kommt) && x.linie !== 1) n++; this.n = n; } return this.n; }
  suche(w) {
    if (w.fern) return;                                                                                  // beim Flug ins All beginnt nichts
    const sim = w.sim, k = w.kam; let best = null, bd = 1e9;
    for (const v of sim.voelker) {
      if (!(v.andacht > 0) || !v.altar || v.andacht < 55) continue;
      const key = `${sim.saat}:${sim.ort ?? 'h'}:${v.id}`; if (this.gespielt.get(key) === v.andachtNr) continue;
      const d = Math.hypot(k.x - v.altar.x, k.y - w.boden(v.altar.x, v.altar.z), k.z - v.altar.z); if (d < bd) { bd = d; best = { v, key }; }
    }
    if (!best || bd > 330) return;
    this.starte(best.v, best.key, bd, w);
  }
  starte(v, key, d, w) {
    const sim = w.sim, ton = this.ton, tempo = w.tempo, rest = ((v.andacht > 0 ? v.andacht + NACHKLANG : v.nachklang) / (TAKT * tempo)), dauer0 = klemme(rest - 0.5, 4, 16.6), kurz = tempo > 2.2 || dauer0 < 8, dauer = kurz ? Math.min(4.6, dauer0) : dauer0;
    this.gespielt.set(key, v.andachtNr); this.sim = sim; this.volk = v; this.nr = v.andachtNr; this.kurz = kurz; this.start = performance.now(); this.zeileNr = -1;
    const a = anbetung(sim, v, this.letzte.get(key) || [], { dauer }); this.letzte.set(key, [...a.paare, a.schluss]);
    const plan = kurz || dauer < 6 ? { zeilen: [], ende: dauer } : zeitplan(a.zeilen, { dauer, takt0: w.zeit + 0.08 }); this.plan = plan; this.laune = a.laune; this.spricht = !kurz && dauer >= 9;
    const c = ton.c; if (!c || c.state !== 'running') return;
    const t = tonart(v, a.laune); this.hall ||= hallImpuls(c);
    this.szene = new Szene(c, ton.aus, { stufe: v.stufe | 0, wurzel: t.wurzel, modus: t.modus, beat: kurz ? 0.3 : SCHLAG / 4, start: kurz ? undefined : schlagZeit(w.zeit + 0.08, 0.9), variante: v.andachtNr % 3, kurz, zeilen: plan.zeilen, stimmen: klemme(Math.round(this.betende(sim) / 2) + 3, 3, 10), pegel: 0, hall: this.hall, halle: this.hallen?.[this.raum = this.raum ? 0 : 1], dauer, seed: v.andachtNr * 31 + v.id });
    this.start = performance.now() + 80;   // zum Takt: w.zeit gilt für performance.now(); der Ton hängt nach, daher Schlag 80 ms früher                                                              // der Ton setzt 80 ms nach dem Beginn der Uhr ein
  }
  // Textzeile und Sprachausgabe nach der Uhr
  zeigeText(w, g) {
    const plan = this.plan; if (!plan || !plan.zeilen.length) return;
    const t = this.jetzt = this.uhr(); let i = -1; plan.zeilen.forEach((z, k) => { if (t >= z.ab - 0.05) i = k; });
    const el = this.el, z = plan.zeilen[i]; if (!el || !z || t > z.ab + z.dauer + 1.1 || g < 0.12) { this.verberge(); return; }
    if (i !== this.zeileNr) {
      this.zeileNr = i; el.hidden = false; el.className = z.wer; el.replaceChildren();
      const wer = document.createElement('span'), txt = document.createElement('span'); wer.className = 'wer'; wer.textContent = z.wer === 'vor' ? 'Vorsänger: ' : 'Chor: '; txt.className = 'text'; this.silbeEl = [];
      for (const s of z.teile) { const e = document.createElement('span'); e.textContent = s.t; if (s.silbe) { e.className = 's'; this.silbeEl.push(e); } txt.append(e); } el.append(wer, txt); this.umsetzen(w);
      if (this.spricht && this.sprache && ton_an(this.ton) && g > 0.28) this.sprich(z, i, g);
    }
    // Silben leuchten im Takt
    const sil = z.teile.filter((x) => x.silbe), ws = sil.map((s, k) => gewicht(s, k === sil.length - 1)), tot = ws.reduce((a, b) => a + b, 0) || 1, f = klemme((t - z.ab) / z.dauer, 0, 1.2) * tot; let cum = 0, aktiv = -1;
    ws.forEach((x, k) => { if (f >= cum && f < cum + x) aktiv = k; cum += x; });
    this.silbeEl?.forEach((e, k) => { const c = k < aktiv || (aktiv < 0 && f > 0) ? 'g' : k === aktiv ? 'jetzt' : ''; if (e.dataset.z !== c) { e.dataset.z = c; e.className = 's ' + c; } });
    if (performance.now() - (this.umUhr || 0) > 200) { this.umUhr = performance.now(); this.umsetzen(w); }
  }
  // Die Zeile sitzt über allem, was unten offen ist: Gespräch, Knöpfe, Tableiste, Blatt oder Steckbrief. Ein Blatt an der Seite stört sie nicht
  umsetzen() {
    const el = this.el; if (!el) return; const H = innerHeight, q = el.getBoundingClientRect(), da = [];
    for (const e of document.querySelectorAll('#gespraech:not(.alt), #sprechen, #steuer, #leiste, #zufall, #maechte, #rechts > section, #wille')) { const r = e.getBoundingClientRect(); if (r.height > 0 && r.width > 0 && e.childElementCount) da.push(r); }
    const u = lage(q, da, H, document.getElementById('zeit')?.getBoundingClientRect().bottom || 0); el.style.setProperty('--chorunten', `${Math.round(H - u)}px`);
    // Auf kleinen Schirmen kann von oben schon eine Karte oder Meldung bis hierher reichen. Die braucht eine Antwort, der Gesang ist auch ohne Text zu hören
    let eng = false; for (const e of document.querySelectorAll('.gebet, #zufall, #ziel, #wille, #gespraech:not(.alt)')) { const r = e.getBoundingClientRect(); if (r.height > 0 && r.left < q.right && r.right > q.left && r.top < u && r.bottom > u - q.height) eng = true; } el.style.visibility = eng ? 'hidden' : '';
  }
  sprich(z, i, g) {
    const s = this.sprachKI; if (!s) return;
    try {
      if (s.speaking || s.pending) { if (!this.sprichtSelbst) s.cancel(); else if (s.pending) return; }      // Eine Zeile des Chors spricht immer aus. Hängt er schon eine Zeile zurück, bleibt die nächste beim Gesang
      const u = new SpeechSynthesisUtterance(z.text.replace(/…/g, ',')), vs = this.stimmen, paar = Math.floor(i / 2), V = vs[(paar + (z.wer === 'chor' ? 1 : 0)) % vs.length];
      u.voice = V; u.lang = V.lang || 'de-DE'; u.rate = z.dauer ? klemme(u.text.length / ((this.zps || 14) * (z.dauer + 0.15)), 0.95, 1.4) : klemme(1.02 * z.tempo, 0.9, 1.5);      // so schnell, dass die Zeile vor der nächsten fertig ist
      u.pitch = z.wer === 'vor' ? 1.05 + 0.12 * (paar % 2) : 0.72 + 0.1 * (paar % 2); u.volume = klemme(this.ton.laut * (0.55 + 0.6 * g), 0, 1);
      if (u.volume < 0.05) return; if (!this.sprichtSelbst) this.sprichtLaut = false; this.sprichtSelbst = true; let ab = 0; u.onstart = () => { ab = performance.now(); this.sprichtLaut = true; };
      u.onerror = () => { if (!s.speaking && !s.pending) this.sprichtSelbst = false; }; u.onend = () => { const d = (performance.now() - ab) / 1000; if (ab && d > 0.5 && u.text.length > 14) this.zps = klemme((this.zps || 14) * 0.6 + u.text.length / d / u.rate * 0.4, 8, 22); u.onerror(); }; s.speak(u);
    } catch { /* ohne Sprachausgabe geht es weiter */ }
  }
}
// Unterkante der Zeile q: möglichst tief, aber über jedem Kasten, der sie in der Breite trifft und unten im Bild steht. Nie höher als die Zeittafel reicht
export function lage(q, da, H, oben = 0, luft = 10) { let u = H - luft; for (const r of da.filter((r) => r.left < q.right && r.right > q.left && (r.bottom > H * 0.5 || r.bottom - r.top > H * 0.5)).sort((a, b) => b.bottom - a.bottom)) if (r.bottom > u - q.height && r.top - luft >= oben + q.height) u = Math.min(u, r.top - luft); return u; }
const ton_an = (t) => t.an && t.laut > 0.02;
