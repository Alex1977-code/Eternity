// Was man von Nahem hört: erhabene Musik beim Heranzoomen und Bewohner, die man versteht.
// Die Musik ist eigens für dieses Spiel komponiert und entsteht live. Zufall nur in Ton und Oberfläche, die Welt merkt davon nichts.
import { Szene, SKALEN, tonart, REZEPT, hallImpuls } from './chor.js';
import { streu } from '../sim/persoenlichkeit.js';

const klemme = (x, a, b) => (x < a ? a : x > b ? b : x), stufig = (a, b, x) => { const t = klemme((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const weiblich = (w) => (w.char ? !!w.char.frau : (w.id * 2654435761 >>> 0) % 2 === 1);      // wie in sim/wille.js
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const grad = (s, d) => { const l = SKALEN[s], n = l.length; return l[((d % n) + n) % n] + 12 * Math.floor(d / n); };
const wahl = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const merke = (k, w) => { try { localStorage.setItem(k, w); } catch { /* nur für dieses Mal */ } };

// ---------- Komposition: drei ruhige Weisen zu acht Takten. Stufen der Tonleiter und Schläge, die Linie steigt und kommt nach Hause ----------
export const WEISEN = [
  { folge: [0, 4, 5, 3, 0, 3, 4, 0], thema: [[[4, 3], [5, 1]], [[6, 2], [8, 2]], [[7, 3], [5, 1]], [[5, 2], [7, 2]], [[9, 3], [8, 1]], [[7, 2], [5, 2]], [[6, 2], [8, 2]], [[7, 4]]] },
  { folge: [5, 3, 0, 4, 5, 3, 4, 0], thema: [[[9, 2], [7, 2]], [[10, 3], [9, 1]], [[9, 2], [7, 2]], [[8, 4]], [[12, 3], [11, 1]], [[10, 2], [12, 2]], [[11, 2], [8, 2]], [[7, 4]]] },
  { folge: [0, 2, 3, 0, 3, 0, 4, 0], thema: [[[2, 2], [4, 2]], [[6, 3], [4, 1]], [[5, 2], [7, 2]], [[7, 2], [9, 2]], [[10, 3], [9, 1]], [[9, 2], [7, 2]], [[8, 3], [6, 1]], [[7, 4]]] },
];
export const SCHLAG = 0.92;
export function weise(p) {
  const { folge, thema } = WEISEN[(p.variante | 0) % WEISEN.length], m = p.modus, w = p.wurzel, b = SCHLAG, start = 0.6, noten = [];
  const leit = (d, g) => (m === 'moll' && d === 4 && ((g % 7) + 7) % 7 === 6 ? 1 : 0), ton = (d, g) => grad(m, g) + leit(d, g);      // in Moll führt der Leitton nach Hause
  const ho = w + 12 + Math.max(...thema.flat().map(([g]) => grad(m, g))) > 82 ? 0 : 12;      // nie schrill: hohe Weisen eine Oktave tiefer
  folge.forEach((d, i) => {
    const t0 = start + i * 4 * b, c = [0, 2, 4].map((q) => ton(d, d + q)), kraft = [0.62, 0.7, 0.78, 0.8, 1, 0.94, 0.86, 0.72][i];
    noten.push({ t: t0, rolle: 'akkord', dauer: 4 * b + 0.9 + (i === 7 ? 1.5 : 0), ton: c.map((x) => w + x), kraft, bar: i });
    let t = t0; for (const [g, l] of thema[i]) { noten.push({ t, rolle: 'melodie', m: w + ho + ton(d, g), dauer: l * b + (i === 7 ? 1.2 : 0.12), kraft, bar: i }); t += l * b; }
    [0, 1, 2, 3, 2, 1].forEach((k, j) => { if (i < 7 || j < 4) noten.push({ t: t0 + j * b * 2 / 3, rolle: 'harfe', m: w + [c[0], c[1], c[2], c[0] + 12][k], dauer: 2.4, kraft: kraft * (j ? 0.8 : 1), bar: i }); });
  });
  return { noten: noten.sort((x, y) => x.t - y.t), ende: start + folge.length * 4 * b + 1.6, takte: folge.length };
}

// Die Weise in Klang. Chor ohne Worte, Streicher und Harfe; die Leitstimme gehört zum Zeitalter des Volks
export class Weihe extends Szene {
  constructor(c, ziel, p) { super(c, ziel, { ...p, beat: SCHLAG, start: 0.6, zeilen: [], dauer: 0 }); }
  plane() {
    const s = weise(this.p), T = this.t0, st = klemme(this.p.stufe | 0, 0, 7), lead = REZEPT[st].lead; this.musik = s; this.ende = s.ende;
    for (const n of s.noten) this.nach(n.t, () => {
      const t = T + n.t, k = n.kraft;
      if (n.rolle === 'akkord') {
        const [a, b, d] = n.ton, tief = [a - 12, d - 12, a, b, d].filter((m) => m > 38);
        if (st < 3) this.flaeche(t, [a, d, b + 12], 0.042 * k, n.dauer); else { this.streicher(t, [a, b, d, a + 12], 0.022 * k, n.dauer); this.streicher(t, [d - 12], 0.013 * k, n.dauer); }
        if (st === 3 || st === 4) for (const m of tief.slice(0, 2)) this.orgel(t, mtof(m), 0.018 * k, n.dauer);
        const g = this.sustain(t, n.dauer, 0.1 * k, 0.5, this.sum, 0.9); this.osz('sine', mtof(a - 12 < 36 ? a : a - 12), t, t + n.dauer + 0.05).connect(g);
        if (n.bar === 0 || n.bar === 4) this.glocke(t, mtof(a + 24), 0.03, 5);
      } else if (n.rolle === 'harfe') { if (st >= 1) this.harfe(t, mtof(n.m), 0.045 * n.kraft, n.dauer, this.sum, ((n.m * 7) % 5 - 2) * 0.18); }
      else {
        const f = mtof(n.m), a = 0.075 * k;
        if (lead === 'floete') this.floete(t, f, a, n.dauer, 0.012); else if (lead === 'glas' || lead === 'synth') this.glas(t, f, a, n.dauer + 1.6); else if (lead === 'epiano') this.epiano(t, f, a * 1.2, n.dauer + 1.4); else this.harfe(t, f, a * 1.3, 3, this.sum, 0.1);
        if (n.bar >= 3 && st >= 2) this.horn(t, f / 2, 0.034 * k, n.dauer + 0.2);
      }
    });
  }
  planeChor() {
    const n = this.ereignisse.length; super.planeChor(); this.ereignisse.length = n;      // nur die Stimmen, nicht das Summen der Andacht
    for (const a of this.musik.noten) if (a.rolle === 'akkord') this.nach(Math.max(0, a.t - 0.05), () => this.stimmen.forEach((s, i) => this.silbe(s, this.t0 + a.t, a.dauer, this.waehleTon(s, a.ton, i * 2 + (a.bar >> 1)), a.bar < 2 || a.bar === 7 ? 'u' : a.bar === 4 || a.bar === 5 ? 'a' : 'o', null, (a.bar === 4 || a.bar === 5 ? 0.045 : 0.06) * a.kraft, true)));
  }
}

// ---------- Wann sie erklingt ----------
export const NAHE = [38, 92];      // darunter volle Stärke, darüber still (Abstand des Blicks)
export const STAERKE = 1.15;
// Jede Weise wird einmal im Hintergrund gerechnet und danach nur noch abgespielt. Live kostete sie dauernd Rechenzeit und machte das Handy warm
let halle = null; const Off = () => globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
export async function rechne(p, rate = 32000) {
  const c = new (Off())(2, Math.ceil(33.8 * rate), rate); if (halle?.sampleRate !== rate) halle = hallImpuls(c);
  const s = new Weihe(c, c.destination, { ...p, pegel: 1, hall: halle, t0: 0 });
  for (let t = 1.5; s.i < s.ereignisse.length; t += 1.5) { s.tick(t, 0); await new Promise((r) => setTimeout(r, 15)); }      // in kleinen Stücken über mehrere Bilder, damit nichts ruckelt
  return new Promise((r, f) => { c.oncomplete = (e) => r(e.renderedBuffer); const q = c.startRendering(); q?.then?.(r, f); });
}
const andacht = (chor) => !!chor.plan && !(chor.dist >= 90);      // die ferne Andacht eines anderen Volks stört hier niemanden
export class Naehemusik {
  constructor(ton, chor, rechner = rechne) {
    this.ton = ton; this.chor = chor; this.rechner = rechner; this.an = wahl('eternity-nahmusik') !== 'aus'; this.fertig = new Map(); this.rechnet = null; this.laeuft = null; this.alt = null; this.nr = 0; this.leer = 0; this.sperre = 0; this.volk = this.sim = this.naechste = null;
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) this.ende(0.2); });
  }
  schalte(an) { this.an = !!an; merke('eternity-nahmusik', an ? 'an' : 'aus'); if (!an) this.ende(1); }
  // Während der Andacht singt der Chor allein, bei Unheil schweigt die Musik
  soll(o) { return !this.an || !this.ton.an || !o.laeuft || o.fern || andacht(this.chor) ? 0 : (1 - stufig(NAHE[0], NAHE[1], o.dist)) * (o.volk ? 1 : 0.7) * (1 - 0.92 * klemme(o.unheil || 0, 0, 1)); }
  // Tonart und Leitstimme kommen vom Volk, das man gerade ansieht. Steht kurz niemand im Bild, bleibt es beim letzten
  weise(o, nr) { if (o.volk || o.sim !== this.sim) { this.volk = o.volk; this.sim = o.sim; } const v = this.volk, a = v ? tonart(v, klemme(((v.stimmung ?? 0.5) - 0.42) * 2, -1, 1)) : { wurzel: 50, modus: 'dur' }, p = { stufe: v ? v.stufe | 0 : 0, wurzel: a.wurzel, modus: a.modus, variante: nr % (o.handy ? 2 : 3), stimmen: o.handy ? 4 : 6 }; return { p, k: `${p.stufe}|${p.wurzel}|${p.modus}|${p.variante}` }; }
  bereite(o, nr) {
    if (this.rechnet || this.sperre > 0 || !Off() || this.naechste && (this.laeuft || this.fertig.has(this.naechste))) return; const { p, k } = this.weise(o, nr); if (this.laeuft) this.naechste = k; if (this.fertig.has(k)) return; this.rechnet = k;
    this.rechner(p, o.handy ? 24000 : 32000).then((b) => { this.fertig.set(k, b); const viel = o.handy ? 2 : 3; for (const q of this.fertig.keys()) if (this.fertig.size > viel && q !== k && q !== this.laeuft?.k) this.fertig.delete(q); }, () => { this.sperre = 60; }).finally(() => { this.rechnet = null; this.sperre = Math.max(this.sperre, 6); });      // Pause: Zwischen zwei Völkern wechselt der Blick oft hin und her
  }
  ende(d) { const t = this.ton.c?.currentTime ?? 0; for (const s of [this.laeuft, this.alt]) if (s) { s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, d / 3); try { s.q.stop(t + d * 2); } catch { /* war schon zu Ende */ } } this.laeuft = this.alt = this.naechste = null; }
  spiele(c, k) {
    this.bus ||= (() => { const g = c.createGain(); g.gain.value = 0; g.connect(this.ton.aus); return g; })();
    const b = this.fertig.get(k), q = c.createBufferSource(), g = c.createGain(); q.buffer = b; q.connect(g).connect(this.bus); q.onended = () => g.disconnect(); q.start(); this.laeuft = { k, q, g, bis: c.currentTime + b.duration }; this.naechste = null; this.nr++;
  }
  bild(dt, o) {
    const ton = this.ton, c = ton.c, soll = this.pegel = this.soll(o); ton.musik = (ton.musik || 0) + ((this.laeuft ? soll : 0) - (ton.musik || 0)) * Math.min(1, dt); this.sperre -= dt;
    if (!c || c.state !== 'running') return; const t = c.currentTime;
    if (soll < 0.02) { this.leer += dt; if (this.laeuft && this.leer > 5) this.ende(1); } else this.leer = 0;
    // Die nächste Weise setzt ein, während die vorige verklingt. Ist sie noch nicht gerechnet, kommt eine fertige noch einmal
    if (this.laeuft && t > this.laeuft.bis - 2.6) { this.alt = this.laeuft; this.laeuft = null; }
    // Gerechnet wird nur, was bald gebraucht wird: die erste Weise beim Annähern, jede weitere kurz vor dem Ende der laufenden
    if (this.an && ton.an && o.laeuft && !o.fern && (this.laeuft ? t > this.laeuft.bis - 14 : o.dist < NAHE[1] || !this.fertig.size && o.dist < 2 * NAHE[1])) this.bereite(o, this.nr);
    if (!this.laeuft && soll > 0.05) { const { p, k } = this.weise(o, this.nr), da = this.fertig.has(k) ? k : this.fertig.has(this.naechste) ? this.naechste : [...this.fertig.keys()].find((q) => q.startsWith(`${p.stufe}|${p.wurzel}|${p.modus}|`)); if (da) this.spiele(c, da); }
    const g = soll * STAERKE * (1 - 0.6 * (ton.rede || 0)); if (this.bus && Math.abs(g - (this.war ?? -1)) > 0.004) { this.bus.gain.setTargetAtTime(g, t, g > (this.war ?? 0) ? 0.9 : 0.4); this.war = g; }
  }
}

// ---------- Wer spricht: Was als Sprechblase zu lesen ist, sagt die Person auch hörbar. Immer nur einer, der Nächste an der Bildmitte zuerst ----------
export class Sprecher {
  constructor(ton, chor) { this.ton = ton; this.chor = chor; const s = wahl('eternity-gespraech'); this.gewaehlt = s === 'an' || s === 'netz' || s === 'aus' ? s : null; this.redet = null; this.ruhe = 0.6; this.gesagt = []; this.faden = null; this.tonlos = 0; this.fremd = 0;
    // Verdeckt läuft kein Bild mehr: Rede beenden und die Umgebung wieder auf ihr Maß bringen
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) { this.still(); ton.rede = ton.musik = 0; if (ton.zuletzt) ton.umgebung(0, ton.zuletzt); } });
  }
  // Ohne eigene Wahl nur mit einer Stimme, die auf dem Gerät selbst entsteht. Netzstimmen nur, wenn sie beim Einschalten die einzigen waren
  get an() { const c = this.chor; return !!c.sprachKI && c.stimmen.length > 0 && this.gewaehlt !== 'aus' && (c.lokalStimmen?.length > 0 || this.gewaehlt === 'netz'); }
  schalte(an) { this.gewaehlt = an ? this.chor.lokalStimmen?.length > 0 ? 'an' : 'netz' : 'aus'; merke('eternity-gespraech', this.gewaehlt); if (!an) this.still(); }
  still() { if (!this.redet) return; this.redet = null; try { this.chor.sprachKI.cancel(); } catch { /* egal */ } }
  stockt() { if (++this.tonlos >= 3) { this.tonlos = 0; this.ruhe = 60; } }      // Die Sprachausgabe bleibt stumm: eine Minute Pause
  static klang(w) { const kind = w.alter < 220, s = (streu(w.id, 3, 77) - 0.5) * 0.16, f = weiblich(w); return { pitch: klemme((kind ? 1.55 : w.linie === 1 ? 0.45 : f ? 1.12 : 0.72) + s, 0.1, 2), rate: kind ? 1.12 : 1.04 + s * 0.4 }; }
  suche(o) {
    const l = []; for (const b of o.blasen.reden) if (b.rest > 0 && b.klasse === 'rede da') l.push([b, 0]); for (const b of o.blasen.denken) if (b.rest > 0.8 && (b.klasse === 'rede da' || b.klasse === 'da' && o.sim.wesen.find((q) => q.id === b.id)?.betet)) l.push([b, 260]);      // Rufe und Gebete, aber keine stillen Gedanken
    let best = null, wert = 1e9; for (const [b, malus] of l) { if (this.gesagt.includes(b.text)) continue; const x = Math.hypot(b.x - o.B / 2, b.y - o.H / 2) + malus - (this.faden?.includes(b.id) ? 400 : 0); if (x < wert) { wert = x; best = b; } } return best;
  }
  bild(dt, o) {
    const ton = this.ton, jetzt = performance.now(), darf = o.laeuft && this.an && ton.an && ton.laut > 0.02 && !o.fern && o.dist < 46 && o.tempo > 0 && o.tempo <= 1.5 && !andacht(this.chor);
    if (this.redet && (!darf || jetzt > this.redet.bis)) { if (darf && !this.redet.laut) this.stockt(); this.still(); }
    if (!darf || this.redet) this.fremd = 0;
    if (darf && !this.redet && (this.ruhe -= dt) < 0) {
      this.ruhe = 0.15; const s = this.chor.sprachKI; if (!(s.speaking || s.pending) || this.chor.sprichtSelbst) this.fremd = 0; else { this.fremd ||= jetzt; if (jetzt - this.fremd > 4000) { this.fremd = 0; try { s.cancel(); } catch { /* egal */ } } }      // eine hängende fremde Rede sperrt niemanden aus
      const b = s.speaking || s.pending ? null : this.suche(o), w = b && o.sim.wesen.find((q) => q.id === b.id);
      if (w) {
        const text = b.text.replace(/[„“”"]/g, '').replace(/…/g, ',').trim(), k = Sprecher.klang(w), vs = this.chor.stimmen, V = vs[Math.floor(streu(w.id, 5, 91) * vs.length) % vs.length], g = o.sim.gespraeche?.find((q) => q.a === w.id || q.b === w.id), nah = 1 - 0.45 * stufig(16, 46, o.dist);
        try {
          const u = new SpeechSynthesisUtterance(text), ich = this.redet = { bis: jetzt + 2500 + text.length * 130 }; u.voice = V; u.lang = V.lang || 'de-DE'; u.pitch = k.pitch; u.rate = k.rate; u.volume = klemme(ton.laut * 1.25 * nah, 0, 1);
          u.onstart = () => { ich.laut = true; this.tonlos = 0; }; u.onend = u.onerror = () => { if (this.redet === ich) { this.redet = null; this.ruhe = g ? 0.12 : 1.6; if (!ich.laut) this.stockt(); } }; s.speak(u);
        } catch { this.redet = null; this.ruhe = 5; }
        this.gesagt.push(b.text); if (this.gesagt.length > 16) this.gesagt.shift(); this.faden = g ? [g.a, g.b] : null;
      }
    }
    // Solange jemand hörbar spricht, treten Umgebung, Musik und Chor zurück
    const ziel = this.redet?.laut || this.chor.sprichtSelbst && this.chor.sprichtLaut ? 1 : 0; ton.rede = (ton.rede || 0) + (ziel - (ton.rede || 0)) * Math.min(1, dt * (ziel ? 9 : 2));
  }
}
