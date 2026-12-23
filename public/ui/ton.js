// Die Klangwelt. Alles entsteht live im Browser, es gibt keine Tondateien.
import { kontext, wecke } from './weck.js';
const zuf = (a, b) => a + Math.random() * (b - a);

export class Ton {
  constructor() {
    this.an = localStorage.getItem('eternity-ton') !== 'aus';
    const l = parseFloat(localStorage.getItem('eternity-lautstaerke')); this.laut = Number.isFinite(l) ? l : 0.8;
    this.uhr = { vogel: 2, moewe: 5, feuer: 0, hammer: 1, tier: 6, stimme: 0 };
  }
  // Browser erlauben Ton erst nach einem Klick, deshalb startet alles hier
  start() { if (this.c) { wecke(this.an); return; } const c = kontext(); if (!c) return; wecke(this.an); this.baue(c); }
  baue(c) {
    this.c = c;
    this.aus = c.createGain(); this.aus.gain.value = this.an ? this.laut : 0;
    const k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 5; k.attack.value = 0.004; k.release.value = 0.3;
    this.mess = c.createAnalyser(); this.mess.fftSize = 2048;
    // Unter 30 Hz hört man nichts, es brächte nur die Regelung zum Pumpen
    const tief = c.createBiquadFilter(); tief.type = 'highpass'; tief.frequency.value = 30; tief.Q.value = 0.6;
    this.aus.connect(tief).connect(k).connect(this.mess).connect(c.destination);
    // Hall: ein kurzer, dunkler Nachklang wie im Freien, keine Kirche. Die Höhen verklingen zuerst
    const n = Math.round(c.sampleRate * 1.3), ir = c.createBuffer(2, n, c.sampleRate); for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); let l = 0; for (let i = 0; i < n; i++) { const x = i / n; l += ((Math.random() * 2 - 1) - l) * (0.62 - 0.52 * Math.min(1, x * 2.5)); d[i] = l * Math.pow(1 - x, 4.5); } }
    this.hall = c.createConvolver(); this.hall.buffer = ir; const hg = c.createGain(); hg.gain.value = 0.2; this.hall.connect(hg).connect(this.aus);
    this.weiss = this._puffer(11, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    // Zittern: langsames, unregelmäßiges Auf und Ab, damit Feuer flackert statt gleichmäßig zu pulsieren
    this.zitter = this._puffer(13, (d) => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { a += ((Math.random() * 2 - 1) - a) * 0.0009; b += (a - b) * 0.0009; d[i] = b; } let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); for (let i = 0; i < d.length; i++) d[i] /= m; });
    this.braun = this._puffer(19, (d) => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); for (let i = 0; i < d.length; i++) d[i] /= m; });
    // Dauerklänge, deren Stärke der Ort bestimmt
    const L = this.lagen = {};
    const lage = (name, puffer, typ, f, q = 0.7) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = puffer; s.loop = true; s.playbackRate.value = zuf(0.92, 1.06); b.type = typ; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(this.aus); s.start(0, zuf(0, puffer.duration)); L[name] = { g, b, s }; return L[name]; };
    const schwelle = (l, hz, tiefe, fx = 0) => { const o = c.createOscillator(), g = c.createGain(), vg = c.createGain(); o.frequency.value = hz; g.gain.value = tiefe; vg.gain.value = 1; l.b.disconnect(); l.b.connect(vg).connect(l.g); o.connect(g).connect(vg.gain); if (fx) { const h = c.createGain(); h.gain.value = fx; o.connect(h).connect(l.b.frequency); } o.start(); };
    const flacker = (l, tiefe) => { const s = c.createBufferSource(), g = c.createGain(), vg = c.createGain(); s.buffer = this.zitter; s.loop = true; g.gain.value = tiefe; vg.gain.value = 1; l.b.disconnect(); l.b.connect(vg).connect(l.g); s.connect(g).connect(vg.gain); s.start(0, zuf(0, this.zitter.duration)); };
    schwelle(lage('brandung1', this.weiss, 'lowpass', 900), 0.105, 0.75, 480); schwelle(lage('brandung2', this.weiss, 'bandpass', 620, 0.5), 0.073, 0.8, 260); lage('meer', this.braun, 'lowpass', 420);
    schwelle(lage('wind', this.weiss, 'bandpass', 420, 1.6), 0.13, 0.6, 190); schwelle(lage('blaetter', this.weiss, 'highpass', 3400), 0.19, 0.65);
    lage('regen', this.weiss, 'highpass', 1500); lage('regen2', this.weiss, 'bandpass', 520, 0.6); lage('grollen', this.braun, 'lowpass', 95); flacker(lage('brand', this.weiss, 'bandpass', 760, 0.5), 0.45); lage('stadt', this.braun, 'bandpass', 210, 0.6);
    schwelle(lage('volk', this.weiss, 'bandpass', 560, 2.4), 3.7, 0.7, 240); schwelle(lage('volk2', this.weiss, 'bandpass', 1150, 3.5), 5.1, 0.75, 350);
    // Grillen: hoher Ton, in schnellen Pulsen
    { const o = c.createOscillator(), p = c.createOscillator(), pg = c.createGain(), v = c.createGain(), g = c.createGain(), t = c.createOscillator(), tg = c.createGain(); o.frequency.value = 4350; p.type = 'square'; p.frequency.value = 27; pg.gain.value = 0.5; v.gain.value = 0.5; t.frequency.value = 1.7; t.type = 'square'; tg.gain.value = 0.5; const v2 = c.createGain(); v2.gain.value = 0.5; g.gain.value = 0; o.connect(v).connect(v2).connect(g).connect(this.aus); p.connect(pg).connect(v.gain); t.connect(tg).connect(v2.gain); o.start(); p.start(); t.start(); L.grillen = { g }; }
    // Weltraum: ruhiger, tiefer Akkord
    { const g = c.createGain(); g.gain.value = 0; for (const [f, a] of [[55, 0.5], [82.4, 0.35], [110.3, 0.25], [164.8, 0.12], [220.6, 0.07]]) { const o = c.createOscillator(), h = c.createGain(), w = c.createOscillator(), wg = c.createGain(); o.frequency.value = f; h.gain.value = a * 0.7; w.frequency.value = zuf(0.04, 0.12); wg.gain.value = a * 0.3; w.connect(wg).connect(h.gain); o.connect(h).connect(g); o.start(); w.start(); } g.connect(this.aus); g.connect(this.hall); L.all = { g }; }
  }
  // Rauschen als Schleife ohne hörbare Naht: Das Ende geht eine halbe Sekunde lang in den Anfang über. Lang genug, dass sich nichts erkennbar wiederholt
  _puffer(sek, fn) { const r = this.c.sampleRate, n = r * sek, f = r >> 1, roh = new Float32Array(n + f); fn(roh); const b = this.c.createBuffer(1, n, r), d = b.getChannelData(0); d.set(roh.subarray(0, n)); for (let i = 0; i < f; i++) { const w = i / f * Math.PI / 2; d[i] = roh[i] * Math.sin(w) + roh[n + i] * Math.cos(w); } return b; }
  schalte() { this.an = !this.an; localStorage.setItem('eternity-ton', this.an ? 'an' : 'aus'); this.start(); this._pegel(); return this.an; }
  lautstaerke(x) { this.laut = x; localStorage.setItem('eternity-lautstaerke', x); if (!this.an && x > 0) { this.an = true; localStorage.setItem('eternity-ton', 'an'); } this.start(); this._pegel(); }
  _pegel() { if (this.c) this.aus.gain.setTargetAtTime(this.an ? this.laut : 0, this.c.currentTime, 0.08); }
  // Lautheit, die wirklich am Ausgang ankommt (für Tests)
  messe() { if (!this.mess) return 0; const d = new Float32Array(2048); this.mess.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((a, x) => a + x * x, 0) / d.length); }

  // Jedes Bild: Was hört man hier gerade?
  umgebung(dt, o) {
    this.zuletzt = o;
    if (!this.c || !this.an) return;
    const L = this.lagen, t = this.c.currentTime, nah = Math.exp(-o.hoehe / 75), mittel = Math.exp(-o.hoehe / 260), ruhig = (this.duck ?? 1) * (1 - 0.6 * (this.rede || 0)) * (1 - 0.35 * (this.musik || 0)), setze = (n, x) => L[n].g.gain.setTargetAtTime(x * ruhig, t, 0.35);   // duck: der Chor der Andacht senkt Umgebung und Menge, rede: jemand spricht, musik: die Weise von Nahem erklingt
    const kueste = Math.max(0.12, 1 - o.kueste / 34), still = 1 - 0.55 * o.eis;
    setze('brandung1', (0.10 + 0.30 * nah) * kueste * mittel * still); setze('brandung2', 0.36 * kueste * mittel * still); setze('meer', 0.30 * mittel);
    setze('wind', (0.05 + 0.16 * Math.min(1, o.hoehe / 120) + 0.16 * o.eis + 0.2 * o.dunkel) * Math.exp(-o.hoehe / 900)); setze('blaetter', 0.045 * nah * o.wald * still);
    setze('regen', 0.16 * o.nass * mittel); setze('regen2', 0.26 * o.nass * mittel); setze('grollen', Math.min(0.75, o.lava * 0.6 + o.beben * 0.4) * Math.exp(-o.hoehe / 700)); setze('brand', (o.lava * 0.25 + o.brand * 0.4) * mittel);
    setze('stadt', o.stufe >= 4 ? 0.34 * o.dorf * nah : 0); const red = o.leute * nah * (o.stufe < 6 ? 1 : 0.6) * (1 - 0.7 * o.nacht); setze('volk', 0.085 * red); setze('volk2', 0.045 * red);      // nur ein fernes Gemurmel: Verstehen soll man die, die wirklich sprechen
    setze('grillen', 0.030 * o.nacht * o.wald * nah * still * (1 - o.nass)); setze('all', 0.34 * Math.min(1, Math.max(0, (o.hoehe - 700) / 2600)));
    // einzelne Laute
    const u = this.uhr; for (const k in u) u[k] -= dt;
    if (u.vogel < 0) { u.vogel = zuf(0.5, 3.4); if (o.wald > 0.2 && o.nacht < 0.5 && o.nass < 0.3 && o.eis < 0.4 && o.dunkel < 0.3 && nah > 0.15) this.vogel(nah * o.wald); }
    if (u.moewe < 0) { u.moewe = zuf(5, 14); if (kueste > 0.5 && o.leben > 3 && o.nacht < 0.5 && mittel > 0.3 && o.dunkel < 0.3) this.moewe(mittel * kueste); }
    if (u.feuer < 0) { u.feuer = zuf(0.03, 0.22); const f = Math.max(o.feuer * nah, o.brand * mittel); if (f > 0.1) this.knister(f); }
    if (u.hammer < 0) { u.hammer = zuf(0.35, 1.1); if (o.bau > 0 && nah > 0.2) this.hammer(nah, o.stufe); }
    if (u.tier < 0) { u.tier = zuf(6, 17); if (o.tiere > 0 && nah > 0.2) this.tier(nah); }
  }
  _ton(f, dauer, laut, { typ = 'sine', wann = 0, anstieg = 0.02, nach = f, ziel = this.aus, hall = 0, pan = 0 } = {}) {
    if (!this.c || !this.an) return;
    const c = this.c, t = c.currentTime + wann, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = typ; o.frequency.setValueAtTime(f, t); if (nach !== f) o.frequency.exponentialRampToValueAtTime(nach, t + dauer); p.pan.value = pan;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + anstieg); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); o.connect(g).connect(p).connect(ziel);
    if (hall) { const h = c.createGain(); h.gain.value = hall; g.connect(h).connect(this.hall); } o.start(t); o.stop(t + dauer + 0.05); return o;
  }
  _krach(puffer, dauer, laut, typ, f0, f1, { wann = 0, anstieg = 0.01, q = 0.7, hall = 0, pan = 0 } = {}) {
    if (!this.c || !this.an) return;
    const c = this.c, t = c.currentTime + wann, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = puffer; s.loop = true; b.type = typ; b.Q.value = q; p.pan.value = pan; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dauer);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + anstieg); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); s.connect(b).connect(g).connect(p).connect(this.aus); if (hall) { const h = c.createGain(); h.gain.value = hall; g.connect(h).connect(this.hall); } s.start(t, zuf(0, puffer.duration)); s.stop(t + dauer + 0.05);
  }
  vogel(l) { const art = Math.floor(Math.random() * 4), pan = zuf(-0.8, 0.8), f = zuf(2100, 4300), n = [3, 1, 6, 2][art]; for (let i = 0; i < n; i++) this._ton(f * (art === 2 ? 1 + (i % 2) * 0.16 : 1 - i * 0.06), [0.13, 0.5, 0.07, 0.24][art], 0.055 * l, { wann: i * [0.17, 0, 0.085, 0.3][art], nach: f * [1.35, 0.72, 1.1, 1.22][art], pan, hall: 0.25 }); }
  moewe(l) { const pan = zuf(-0.7, 0.7), n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { this._ton(zuf(1250, 1400), 0.34, 0.055 * l, { typ: 'sawtooth', wann: i * 0.4, nach: 820, anstieg: 0.05, pan, hall: 0.5 }); } }
  knister(l) { this._krach(this.weiss, zuf(0.012, 0.05), zuf(0.1, 0.34) * l, 'bandpass', zuf(1400, 4200), 900, { anstieg: 0.002, q: 1.5, pan: zuf(-0.3, 0.3) }); }
  hammer(l, stufe) { const pan = zuf(-0.5, 0.5); if (stufe < 4) { this._krach(this.weiss, 0.07, 0.3 * l, 'bandpass', zuf(700, 1100), 400, { anstieg: 0.002, q: 3, pan, hall: 0.15 }); this._ton(zuf(170, 240), 0.1, 0.16 * l, { pan }); } else { this._ton(zuf(1500, 2100), 0.35, 0.07 * l, { typ: 'triangle', pan, hall: 0.3 }); this._krach(this.weiss, 0.04, 0.2 * l, 'highpass', 2500, 2000, { pan }); } }
  tier(l) { const pan = zuf(-0.7, 0.7), f = zuf(260, 380); this._ton(f, 0.75, 0.085 * l, { typ: 'sawtooth', nach: f * 0.72, anstieg: 0.1, pan, hall: 0.4 }); this._ton(f * 1.5, 0.6, 0.03 * l, { nach: f, anstieg: 0.1, pan }); }

  // Dasselbe Krachen höchstens alle paar Zehntel, auch wenn im Zeitraffer viel zugleich geschieht
  _oft(was, pause) { const t = this.c?.currentTime ?? 0; if (t < (this.zuletzt ||= {})[was]) return true; this.zuletzt[was] = t + pause; return false; }
  donner(staerke) {
    if (this._oft('donner', 0.7)) return;
    this._krach(this.weiss, 0.22, 0.75 * Math.min(1.2, staerke), 'highpass', 1800, 500, { anstieg: 0.003, hall: 0.7 });
    this._krach(this.braun, 1.8 + staerke * 1.3, 1.1 * Math.min(1.5, 0.6 + staerke * 0.5), 'lowpass', 900, 55, { anstieg: 0.03, hall: 0.6 }); this._ton(62, 1.2 + staerke * 0.6, 0.5 * Math.min(1.3, staerke), { nach: 36, hall: 0.2 });
  }
  anflug() { this._krach(this.weiss, 6.4, 0.42, 'bandpass', 180, 3200, { anstieg: 6, q: 1.2, hall: 0.4 }); this._krach(this.braun, 6.4, 1.1, 'lowpass', 90, 700, { anstieg: 6.2 }); this._ton(48, 6.3, 0.4, { nach: 130, anstieg: 6, typ: 'sawtooth', hall: 0.3 }); }
  einschlag() {
    if (this._oft('einschlag', 2)) return;
    this._krach(this.weiss, 0.6, 1.4, 'highpass', 900, 200, { anstieg: 0.002, hall: 0.45 }); this._ton(90, 3, 1.5, { nach: 34, anstieg: 0.004 }); this._ton(55, 4, 1.0, { nach: 32, anstieg: 0.02 });
    this._krach(this.braun, 6.5, 1.9, 'lowpass', 1500, 60, { anstieg: 0.02, hall: 0.25 }); this._krach(this.weiss, 4.5, 0.75, 'bandpass', 2400, 160, { wann: 0.9, anstieg: 0.35, q: 0.5, hall: 0.25 });
    // Trümmer: wenige, verschieden große Aufschläge, die seltener und leiser werden
    for (let i = 0, t = zuf(1.6, 2.4); i < 6; i++, t += zuf(0.5, 1.1) * (1 + i * 0.35)) this._krach(i % 2 ? this.weiss : this.braun, zuf(0.35, 1.5), zuf(0.25, 0.6) * 0.82 ** i * (i % 2 ? 0.35 : 1), 'lowpass', zuf(260, 1500), zuf(50, 140), { wann: t, anstieg: zuf(0.005, 0.12), q: zuf(0.4, 1), pan: zuf(-0.9, 0.9), hall: 0.15 });
  }
  // Saurier: tiefer, rauer Grundton mit Schwebung, je nach Art vom Grollen bis zum Kreischen
  bruell(art, l) {
    const pan = zuf(-0.5, 0.5); if (l < 0.02) return;
    if (art === 'trex') { for (const [f, g] of [[58, 1], [61.5, 0.9], [118, 0.5], [176, 0.25]]) this._ton(f * 1.5, 2.6, 0.5 * g * l, { typ: 'sawtooth', nach: f * 0.62, anstieg: 0.22, pan, hall: 0.6 }); this._krach(this.braun, 2.6, 1.5 * l, 'bandpass', 520, 120, { anstieg: 0.2, q: 0.9, pan, hall: 0.6 }); this._krach(this.weiss, 1.9, 0.25 * l, 'bandpass', 1500, 500, { anstieg: 0.25, q: 1, pan, hall: 0.5 }); }
    else if (art === 'raptor') for (let i = 0; i < 4; i++) { this._ton(zuf(420, 560), 0.13, 0.16 * l, { typ: 'sawtooth', wann: i * 0.16, nach: 260, pan, hall: 0.3 }); this._krach(this.weiss, 0.1, 0.2 * l, 'bandpass', 1900, 900, { wann: i * 0.16, q: 3, pan }); }
    else if (art === 'flug') for (let i = 0; i < 2; i++) { this._ton(zuf(900, 1150), 0.75, 0.10 * l, { typ: 'sawtooth', wann: i * 0.6, nach: 620, anstieg: 0.06, pan, hall: 0.7 }); this._krach(this.weiss, 0.6, 0.16 * l, 'bandpass', 2600, 1500, { wann: i * 0.6, q: 4, pan, hall: 0.6 }); }
    else if (art === 'langhals') { for (const f of [41, 61.5, 82.4]) this._ton(f, 4.2, 0.5 * l, { typ: 'triangle', nach: f * 1.35, anstieg: 1.1, pan, hall: 0.8 }); this._ton(123, 3.8, 0.10 * l, { typ: 'sawtooth', nach: 160, anstieg: 1.2, pan, hall: 0.9 }); }
    else { this._ton(96, 1.3, 0.42 * l, { typ: 'sawtooth', nach: 66, anstieg: 0.12, pan, hall: 0.4 }); this._krach(this.braun, 1.2, 0.8 * l, 'bandpass', 340, 130, { anstieg: 0.1, q: 1.4, pan, hall: 0.3 }); }
  }
  sturm(dauer) { this._krach(this.weiss, dauer, 0.5, 'bandpass', 260, 620, { anstieg: dauer * 0.25, q: 0.8, hall: 0.3 }); this._krach(this.braun, dauer, 1.4, 'lowpass', 160, 260, { anstieg: dauer * 0.3 }); for (let i = 0; i < 5; i++) this._krach(this.weiss, zuf(2, 4), 0.22, 'bandpass', zuf(500, 900), zuf(1100, 1700), { wann: zuf(0, dauer * 0.7), anstieg: 1.2, q: 7, pan: zuf(-0.8, 0.8), hall: 0.4 }); }
  hagel() { for (let i = 0; i < 90; i++) this._krach(this.weiss, 0.035, zuf(0.06, 0.28), 'bandpass', zuf(1800, 5200), 1200, { wann: zuf(0, 11), anstieg: 0.001, q: 2.5, pan: zuf(-0.9, 0.9) }); this._krach(this.weiss, 13, 0.3, 'highpass', 2600, 2200, { anstieg: 2 }); }
  schwarm() { for (const f of [148, 171, 205, 232]) this._ton(f, 20, 0.07, { typ: 'sawtooth', nach: f * 1.08, anstieg: 5, pan: zuf(-0.7, 0.7), hall: 0.2 }); this._krach(this.weiss, 20, 0.34, 'bandpass', 3200, 4400, { anstieg: 5, q: 2 }); }
  welleKlein() { this._krach(this.weiss, 4, 0.35, 'bandpass', 900, 2200, { anstieg: 0.4, q: 0.7, hall: 0.3 }); }
  einsturz() { this._krach(this.braun, 1.3, 0.75, 'lowpass', 1100, 90, { pan: zuf(-0.6, 0.6), hall: 0.2 }); for (let i = 0; i < 5; i++) this._krach(this.weiss, 0.09, 0.22, 'bandpass', zuf(400, 1300), 300, { wann: zuf(0, 0.8), q: 2, pan: zuf(-0.6, 0.6) }); }
  welle() { this._krach(this.weiss, 13, 0.6, 'bandpass', 140, 1100, { anstieg: 6.5, q: 0.4, hall: 0.3 }); this._krach(this.braun, 13, 1.4, 'lowpass', 120, 320, { anstieg: 6.5 }); }
  stimme(art) { const boese = art === 'drohung', g = boese ? 55 : 82.4; [1, 1.5, 2, 3, 4].forEach((m, i) => this._ton(g * m * (boese && i % 2 ? 0.944 : 1), 4.2, 0.36 / (i + 1), { typ: i ? 'sine' : 'triangle', wann: i * 0.06, anstieg: 0.4, hall: 0.9 })); if (boese) this.donner(0.5); }
  akkord() { [261.6, 329.6, 392, 523.3, 659.3].forEach((f, i) => this._ton(f, 3.8, 0.12, { wann: i * 0.1, anstieg: 0.08, hall: 0.8 })); }
  glocke() { for (const [m, a] of [[1, 0.13], [2.01, 0.06], [2.98, 0.035], [4.2, 0.018]]) this._ton(523.3 * m, 2.6 / m ** 0.4, a, { anstieg: 0.004, hall: 0.6 }); }
  tief() { this._ton(65.4, 4, 0.5, { typ: 'triangle', anstieg: 0.6, hall: 0.5 }); this._ton(69.3, 4, 0.28, { wann: 0.1, anstieg: 0.8, hall: 0.5 }); }

  // Menschenstimmen: Sägezahn durch Vokal-Formanten
  _kehle(f, dauer, laut, vokal, { wann = 0, nach = f, anstieg = 0.08, pan = 0, hall = 0.3 } = {}) {
    if (!this.c || !this.an) return;
    const c = this.c, t = c.currentTime + wann, o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), g = c.createGain(), p = c.createStereoPanner(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); if (nach !== f) o.frequency.linearRampToValueAtTime(nach, t + dauer); v.frequency.value = zuf(4.6, 5.8); vg.gain.value = f * 0.009; v.connect(vg).connect(o.frequency); p.pan.value = pan;
    for (const [fr, a, q] of { a: [[760, 1, 7], [1180, 0.6, 8], [2600, 0.18, 9]], o: [[430, 1, 7], [820, 0.5, 8], [2450, 0.08, 9]], u: [[330, 1, 7], [760, 0.25, 8]] }[vokal]) { const b = c.createBiquadFilter(), bg = c.createGain(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; bg.gain.value = a * 2.6; o.connect(b).connect(bg).connect(g); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + anstieg); g.gain.setValueAtTime(laut, t + dauer * 0.7); g.gain.linearRampToValueAtTime(0, t + dauer); g.connect(p).connect(this.aus); if (hall) { const h = c.createGain(); h.gain.value = hall; g.connect(h).connect(this.hall); }
    o.start(t); v.start(t); o.stop(t + dauer + 0.05); v.stop(t + dauer + 0.05);
  }
  // Komische Kleinigkeiten
  posse(art, l) { if (art === 'stolpern') { this._ton(900, 0.42, 0.10 * l, { nach: 190, typ: 'triangle' }); this._krach(this.braun, 0.22, 0.5 * l, 'lowpass', 500, 120, { wann: 0.4 }); this._ton(150, 0.3, 0.12 * l, { wann: 0.42, nach: 240 }); } else if (art === 'schlaf') for (let i = 0; i < 4; i++) { this._krach(this.weiss, 0.9, 0.06 * l, 'bandpass', 180, 420, { wann: i * 2, anstieg: 0.6, q: 5 }); this._krach(this.weiss, 0.7, 0.03 * l, 'bandpass', 1400, 700, { wann: i * 2 + 1, anstieg: 0.2, q: 3 }); } else [0, 4, 7, 12, 7, 4, 0, 7].forEach((h, i) => this._ton(392 * 2 ** (h / 12), 0.2, 0.06 * l, { wann: i * 0.19, typ: 'triangle', hall: 0.15 })); }
  // Die Menge antwortet auf Gottes Taten
  menge(art, laut = 1) {
    const n = 9; for (let i = 0; i < n; i++) { const pan = zuf(-0.8, 0.8), f = zuf(120, 310), l = 0.10 * laut;
      if (art === 'jubel') this._kehle(f * 1.2, zuf(0.7, 1.5), l, 'a', { wann: zuf(0, 1.1), nach: f * zuf(1.3, 1.7), pan });
      else if (art === 'furcht') this._kehle(f * 1.6, zuf(0.5, 1.1), l, 'a', { wann: zuf(0, 0.9), nach: f * zuf(0.9, 1.1), anstieg: 0.03, pan });
      else this._kehle(f, zuf(0.7, 1.3), l * 0.75, 'o', { wann: zuf(0, 0.8), nach: f * 0.86, pan }); }
  }
  // Gesang bei der Andacht: Vorsänger und Chor in alten Quinten
  gesang(laut) {
    const u = this.uhr; if (u.stimme > 0 || laut < 0.03 || !this.c || !this.an) return;
    const weise = [[0, 'o'], [3, 'a'], [5, 'a'], [3, 'o'], [0, 'u'], [-2, 'o'], [0, 'a'], [0, 'o']], takt = 1.15; u.stimme = weise.length * takt + 0.8;
    weise.forEach(([st, vok], i) => { for (const [g, pan, l] of [[110, -0.4, 1], [110.8, 0.35, 0.9], [164.8, 0, 0.7], [220.5, 0.2, 0.55], [219.4, -0.2, 0.5]]) this._kehle(g * 2 ** (st / 12), takt * 1.12, 0.10 * l * laut, vok, { wann: i * takt + zuf(0, 0.07), anstieg: 0.16, pan, hall: 0.8 }); if (i % 2 === 0) this._ton(70, 0.4, 0.35 * laut, { wann: i * takt, nach: 48, anstieg: 0.005, hall: 0.3 }); });
  }
}
