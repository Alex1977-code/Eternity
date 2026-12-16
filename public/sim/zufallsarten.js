// Alle Arten von Zufällen: wo sie geschehen, wer beteiligt ist und was dabei vor sich geht. Den Ablauf führt zufaelle.js.
import { klemme } from './zufall.js';
import { kann } from './volk.js';
import { TEXT, GERETTET, SCHATZ, SCHATZ0, FLASCHE, ERFINDUNG, LADUNG, WOLKE, satz } from './zufallstexte.js';
import { anleger, dachUeber, fahrtOrt, luftFrei, sucheGleis, uferBei, wegLaenge, wegNah } from './fahrten.js';
import { LEUTE, BELEGT, NICHT_HAUS, r2, stufe3, suche, nimm, rolle, sage, entlasse, setzeHin, hausVon, haeuser, hausAbstand, wegFrei, platz, kuestenAbstand, ruftAus, verletze, brenne, brenneFrei, sterbe, ruf, kraft, drinnen, zugOrt } from './zufaelle.js';

const { hypot, cos, sin, atan2, min, max, abs, round, floor } = Math;

// ---------- Beteiligte und Orte ----------
const naechst = (l, p) => l.reduce((a, c) => (hypot(c.x - p.x, c.z - p.z) < hypot(a.x - p.x, a.z - p.z) ? c : a));
// Ein passendes Haus. Beim Testen genügt jedes
function haus(sim, z, v, ort, typen, st0 = 0) { let l = haeuser(v, (b) => typen.includes(b.typ) && (b.stufe || 0) >= st0); if (!l.length && z.test) l = haeuser(v); if (!l.length && z.test) l = v.haeuser; if (!l.length) return null; const b = ort ? naechst(l, ort) : sim.z.wahl(l); z.x = b.x; z.z = b.z; z.b = b.id; return b; }
// Ein Haus, vor dem rechtzeitig jemand steht. Wer weiter weg wohnt, käme erst nach dem Unglück an, und es träfe niemanden. Beim Testen genügt am Ende auch das
function hausMit(sim, z, v, ort, typen, n) { for (let i = 0; i < (z.test ? 8 : 6); i++) { const b = haus(sim, z, v, ort, typen); if (!b) return null; const l = nimm(sim, v, n, b.x, b.z, i < 7 ? NAH : 60); if (l.length) return [b, l]; } return null; }
const NAH = 18, personOrt = (sim, z, v, ort, n = 1) => { const l = nimm(sim, v, n + 5, ort?.x, ort?.z, ort ? 26 : 70).filter((w) => sim.welt.h(w.x, w.z) > sim.welt.meer + 0.2).slice(0, n); if (!l.length) return null; z.x = r2(l[0].x); z.z = r2(l[0].z); return sim.welt.h(z.x, z.z) < sim.welt.meer + 0.2 ? null : l; };
// Vor die Tür stellen, dem Haus zugewandt
const zurTuer = (z, b, l, d = 1.9) => l.forEach((w, k) => { const a = b.rot + ((l.length < 2 ? 0.5 : k / (l.length - 1)) - 0.5) * 1.1; rolle(z, w, 'steht', { x: r2(b.x + sin(a) * d), z: r2(b.z + cos(a) * d), bx: b.x, bz: b.z }); });
const insHaus = (z, b, l) => { for (const w of l) rolle(z, w, 'drin', { x: b.x, z: b.z }); };
const streiche = (sim, z, i) => { entlasse(sim, LEUTE.get(i)); delete z.rollen[i]; z.opfer = z.opfer.filter((k) => k !== i); };
// Trifft alle, die nah dran sind. Wer noch nicht da war, hatte Glück. Wer drin ist, bleibt erst einmal drin
function trifft(sim, z, r, a, b, wirf = 0) { for (const i of [...z.opfer]) { const q = z.rollen[i], w = LEUTE.get(i); if (!q || !w || q.r === 'drin' && q.weg) continue; if (hypot(w.x - z.x, w.z - z.z) > r) { streiche(sim, z, i); continue; } if (wirf) { const e = atan2(w.z - z.z, w.x - z.x), x = w.x + cos(e) * wirf, y = w.z + sin(e) * wirf; if (wegFrei(sim, x, y)) { w.x = x; w.z = y; } } verletze(sim, z, w, sim.z.bereich(a, b)); } }
// Ein paar Schritte vom Wrack weg aussteigen
const raus = (sim, z, d0, d1) => { let k = 0; for (const i in z.rollen) { const r = z.rollen[i], w = LEUTE.get(+i); if (r.r !== 'unterwegs' || !w) continue; const a = k++ * 2.1 + z.id, d = sim.z.bereich(d0, d1); setzeHin(w, z.x + cos(a) * d, z.z + sin(a) * d); r.weg = false; } };
const stimmung = (x) => (sim, z) => { const v = sim.volk(z.v); if (v) v.stimmung = klemme(v.stimmung + x); };
const kurz = (sim, z) => sim.takt - z.pt > 90;
// Das Ereignis wartet, bis die Hauptfigur wirklich da ist
const ankunft = (sim, z) => { const r = z.rollen[z.opfer[0]]; return r && r.da && sim.takt - z.ab > 24; };
const haupt = (z) => z.rollen[z.opfer[0]];
// Glück und Komik ziehen Nachbarn an: staunen, lachen, mit anfassen
function freudig(sim, z, gaffer = 4) { ruf(sim, z, 20, z.kl === 'g' ? 'jubel' : 'staunen', null, 5); z.gaffer = gaffer; }
// Helfer im Kreis oder, mit a0, in einem Bogen aufstellen. Liefert, wer schon da ist
function ring(sim, z, r, pose, a0 = null) { const l = z.helfer.filter((i) => z.rollen[i] && !z.rollen[i].pflegt && !z.rollen[i].rudert); l.forEach((i, k) => { const q = z.rollen[i], a = a0 === null ? k / l.length * 6.283 + z.id : a0 + (k - (l.length - 1) / 2) * 0.5; q.x = r2(z.x + cos(a) * r); q.z = r2(z.z + sin(a) * r); q.bx = z.x; q.bz = z.z; q.pose = pose; if (q.da) q.wert += 0.01; }); return l.filter((i) => z.rollen[i].da); }
const bergab = (sim, x, z, d) => { let a = 0, t = 1e9; for (let k = 0; k < 8; k++) { const h = sim.welt.h(x + cos(k * 0.785) * d, z + sin(k * 0.785) * d); if (h < t) { t = h; a = k * 0.785; } } return a; };

// ---------- Auf See ----------
function seeunfall(sim, z, v, ort, arten, n, von = 9, bis = 24) {
  // Am liebsten eine Fahrt, die gerade draußen ist; nur auf Wunsch wird eine gestellt
  for (const f of sim.fahrten) { if (!arten.includes(f.art) || f.durch || !f.an.length || sim.takt < f.ab) continue; const o = fahrtOrt(sim, f); if (o.teil === 'fort' || hypot(o.x, o.z) > 86 || sim.welt.h(o.x, o.z) > -0.8) continue; const k = kuestenAbstand(sim, o.x, o.z); if (k < von || k > bis + 12) continue; z.x = r2(o.x); z.z = r2(o.z); z.v = f.v; z.st = sim.volk(f.v)?.stufe ?? z.st; z.schiff = { art: f.art, x: z.x, z: z.z, r: r2(o.r) }; sim.fahrten.splice(sim.fahrten.indexOf(f), 1); for (const i of f.an) { const w = LEUTE.get(i); if (w) rolle(z, w, 'unterwegs', { weg: true }); } return true; }
  if (!z.test) return false; let p = null; const a = ort && sim.welt.h(ort.x, ort.z) < -0.8 ? ort : anleger(sim, v); if (!a) return false;
  for (let i = 0; i < 80 && !p; i++) { const w = (a.r ?? 0) + sim.z.normal() * (a === ort ? 3 : 0.8), d = a === ort ? i * 0.3 : sim.z.bereich(von, bis), x = a.x + cos(w) * d, q = a.z + sin(w) * d; if (hypot(x, q) < 84 && sim.welt.h(x, q) < -1 && kuestenAbstand(sim, x, q) > von * 0.9) p = [x, q, w]; } if (!p) return false;
  const l = nimm(sim, v, n); if (!l.length) return false; z.x = r2(p[0]); z.z = r2(p[1]); z.schiff = { art: z.st >= 4 && arten.includes('dampfer') ? 'dampfer' : arten[0], x: z.x, z: z.z, r: r2(p[2]) }; for (const w of l) { setzeHin(w, z.x, z.z); rolle(z, w, 'unterwegs', { weg: true }); } return true;
}
function insWasser(sim, z, r = 2.2) { for (const k in z.rollen) { const q = z.rollen[k], w = LEUTE.get(+k); if (q.r !== 'unterwegs' || !w) continue; const a = sim.z.bereich(0, 6.283), d = sim.z.bereich(r * 0.6, r); setzeHin(w, z.x + cos(a) * d, z.z + sin(a) * d); Object.assign(q, { r: 'schwimmt', weg: false, kraft: r2(0.85 + w.gene[1] * 0.4 + sim.z.zahl() * 0.2) }); sage(sim, q, ruftAus(sim, z), 60); w.angst = klemme(w.angst + 0.3); } }
// Große Schiffe haben Rettungsboote. Eins wird immer rechtzeitig fertig
function beiboot(sim, z) { const k = Object.keys(z.rollen).filter((i) => z.rollen[i].r === 'schwimmt').map(Number).slice(0, 2); if (z.st < 3 || k.length < 2) return; const x = z.x + 2.4, zz = z.z + 1.6; z.boote.push({ x, z: zz, px: x, pz: zz, r: 0, mann: [], an: k, st: 2, voll: 2 }); for (const i of k) z.rollen[i].r = 'bord'; }

// ---------- In der Luft ----------
// Aus einer echten Fahrt oder, auf Wunsch, aus einer gestellten: Bahn vom jetzigen Ort bis zum Aufsetzen
function luftnot(sim, z, v, ort, art, see) {
  const jet = art === 'flugzeug'; let von = null, an = null, fahrt = null; for (const f of sim.fahrten) { if (f.art !== art || f.durch || !f.an.length || sim.takt < f.ab) continue; const o = fahrtOrt(sim, f); if (o.teil === 'fort' || o.teil === 'da' || hypot(o.x, o.z) > (jet ? 225 : 90) || o.y < (jet ? 10 : 8)) continue;      // Reisehöhe erreicht eine Maschine erst draußen über dem Meer: Von dort muss sie es zurück schaffen
    von = [o.x, o.y, o.z, o.r]; an = f.an.map((i) => LEUTE.get(i)).filter(Boolean); fahrt = f; z.v = f.v; break; }
  if (!von && !z.test) return false; an ||= nimm(sim, v, jet ? 4 : 3); if (!an.length) return false; const L = jet ? 84 : 20, rutsch = jet ? (see ? 13 : 9) : 0, m = ort || sim.volk(z.v) || v, w = sim.welt; let F = null;
  const land = jet && !see; for (let i = 0; i < (land ? 8000 : 2600) && !F; i++) {
    const eng = land && i > 3000;      // in der vollen Stadt genügt am Ende eine Lücke zwischen den Häusern
    const weiter = max(0, i - 200), frei = see ? 5.5 : eng ? 2.6 : max(3.3, 5.5 - weiter * 0.004);      // Findet sich nah beim Ort kein freies Feld, wird es eines weiter draußen
    const a = sim.z.bereich(0, 6.283), d = sim.z.bereich(ort ? 0 : see ? 10 : 12, ort ? 4 + i * 0.12 : (see ? 70 : land ? 60 : 42) + min(weiter, 900) * 0.06), x = m.x + cos(a) * d, q = m.z + sin(a) * d, h = w.h(x, q) - w.meer; if (hypot(x, q) > 84 || (see ? h > -1 : h < 0.7 || h > 9 || hausAbstand(sim, x, q) < frei)) continue; if (see) { const k = kuestenAbstand(sim, x, q); if (k < 7 || k > 26) continue; }
    // Die Maschine darf eine Kurve fliegen: Aufgesetzt wird in einer Richtung, die von der Luftlinie abweicht
    const gerade = von ? atan2(q - von[2], x - von[0]) : sim.z.bereich(0, 6.283), r = von ? gerade + sim.z.normal() * min(0.7, i * 0.004) : gerade, l = von ? hypot(x - von[0], q - von[2]) : L; if (l < (jet ? 40 : 6) || l > 260) continue; if (von && jet && abs(atan2(sin(gerade - von[3]), cos(gerade - von[3]))) > 1.2 + i * 0.003) continue;
    const ende = w.h(x + cos(r) * rutsch, q + sin(r) * rutsch), y1 = see ? w.meer : max(w.meer, h + w.meer), y2 = see ? w.meer : ende; let ok = true; for (let k = 0; k <= 6 && ok; k++) { const px = x + cos(r) * rutsch * k / 6, pz = q + sin(r) * rutsch * k / 6, e = w.h(px, pz); if (see ? e > w.meer - 0.7 : e < w.meer + 0.5 || hausAbstand(sim, px, pz) < (eng ? 2.3 : 3) || abs(e - y1 - (y2 - y1) * k / 6) > 0.6 || abs(y2 - y1) > 2.2) ok = false; } if (!ok) continue;
    const weit = jet ? L * (0.7 + 0.6 * (i % 10) / 10) : L, p0 = von || [x - cos(r) * weit, jet ? 27 + max(0, h) : 17 + max(0, h), q - sin(r) * weit, r], f = { art, see, p0: p0.map(r2), p1: [r2(x), r2(y1), r2(q), r2(r)], y2: r2(y2), ab: sim.takt, T: 100, rutsch, Tr: rutsch ? 34 : 0 };
    let weg = 0, vor = null; for (let k = 0; k <= 20; k++) { const o = sturzOrt(f, f.ab + k * 5, {}); if (vor) weg += hypot(o.x - vor.x, o.z - vor.z); vor = o; } f.T = round(max(weg / (jet ? 0.95 : 0.2), jet ? (p0[1] - y1) * 2.2 : 20)); for (const e of jet && !see ? (eng ? [1, 0.75] : [1.25, 1, 0.85]) : [1.25]) if (!F) { f.e = e; if (sturzFrei(sim, f, fahrt, eng)) F = f; }      // flach herein, sonst steiler über die Dächer
  }
  if (!F) return false; if (fahrt) sim.fahrten.splice(sim.fahrten.indexOf(fahrt), 1); const [x1, , z1, r] = F.p1;
  z.x = r2(x1 + cos(r) * rutsch); z.z = r2(z1 + sin(r) * rutsch); z.flug = F; z.anz = F.T + F.Tr; for (const p of an) { rolle(z, p, 'unterwegs', { weg: true }); setzeHin(p, F.p0[0], F.p0[2]); } return true;
}
// Der Sinkflug führt über Berg und Dächer hinweg und an anderen in der Luft vorbei. Erst kurz vor dem Boden wird es eng
function sturzFrei(sim, f, fahrt, eng = false) {
  const o = {}, jet = f.art === 'flugzeug', R = eng ? 1.5 : jet ? 1.9 : 3; const n = Math.max(30, Math.ceil(f.T / 1.8)); for (let k = 1; k < n; k++) { sturzOrt(f, f.ab + f.T * k / n, o); if (abs(o.x) > 99 || abs(o.z) > 99) continue; const tief = o.y - max(f.p1[1], 0); if (o.y < dachUeber(sim, o.x, o.z, R) + (eng ? 0.3 : 0.8) || o.y < sim.welt.h(o.x, o.z) + min(1.5, tief * 0.25) - 0.05) return false; }
  return !jet || luftFrei(sim, fahrt, f.ab, f.T, (t, a) => sturzOrt(f, t, a));
}
// Ort des stürzenden Flugzeugs: erst Sinkflug, dann Rutschen. Auch für die Darstellung, mit Bruchteilen eines Takts
export function sturzOrt(f, takt, o = {}) {
  const t = takt - f.ab, u = klemme(t / f.T), jet = f.art === 'flugzeug', [x0, y0, z0, r0] = f.p0, [x1, y1, z1, r1] = f.p1, l = hypot(x1 - x0, z1 - z0) * 0.4, B = (a, b, c, d, s) => { const q = 1 - s; return q * q * q * a + 3 * q * q * s * b + 3 * q * s * s * c + s * s * s * d; };
  const px = (s) => B(x0, x0 + cos(r0) * l, x1 - cos(r1) * l, x1, s), pz = (s) => B(z0, z0 + sin(r0) * l, z1 - sin(r1) * l, z1, s), py = (s) => y1 + (y0 - y1) * (jet ? (1 - s) ** (f.e ?? 1.25) : 1 - s ** 1.5);
  o.x = px(u); o.z = pz(u); o.y = py(u); const a = max(0, u - 0.02), b = min(1, u + 0.02), dx = px(b) - px(a), dz = pz(b) - pz(a); o.r = atan2(dz, dx); o.neig = jet ? klemme(atan2(py(b) - py(a), hypot(dx, dz) || 1) + (u > 0.86 ? (u - 0.86) * 1.6 : 0), -0.6, 0.2) : 0; o.roll = jet ? (sin(t * 0.14) * 0.22 + 0.14) * (1 - u) : 0; o.fest = 0; o.u = u;
  if (t > f.T && f.Tr) { const k = klemme((t - f.T) / f.Tr), s = f.rutsch * (1 - (1 - k) ** 2); Object.assign(o, { x: x1 + cos(r1) * s, z: z1 + sin(r1) * s, y: y1 + ((f.y2 ?? y1) - y1) * (s / f.rutsch), r: r1, neig: 0, roll: f.see ? 0 : 0.1 * k, fest: k }); } else if (t > f.T) o.fest = 1; return o;
}
// Ort der Rakete, die außer Kontrolle gerät: steigt, kippt, dreht eine Schleife. h: Meter über der Rampe. Auch für die Darstellung
export function raketenOrt(q, takt, o = {}) {
  const R = q.rakete, s = max(0, takt - R.ab) / 10, T = R.T / 10, k = R.k ?? 0.35, kippt = (u) => { const t = klemme((u - T * k) / (T * (1 - k))); return t * t * (3 - 2 * t) * 4.4; }, n = 14; o.x = q.x; o.z = q.z; o.h = 0.6;
  for (let i = 0; i < n; i++) { const u = s * (i + 0.5) / n, w = kippt(u), v = min(6.5, u * 3.4) * s / n; o.x += sin(w) * cos(R.r) * v; o.z += sin(w) * sin(R.r) * v; o.h += cos(w) * v; } o.kipp = kippt(s); return o;
}
// Platzen soll sie in der Luft, nicht im Berg oder im Nachbarhaus
function raketeFrei(sim, z) { const o = {}, y0 = sim.welt.h(z.x, z.z); for (let t = 4; t <= z.rakete.T; t += 2) { raketenOrt(z, z.rakete.ab + t, o); const y = y0 + o.h, weit = hypot(o.x - z.x, o.z - z.z); if (y < sim.welt.h(o.x, o.z) + min(2, o.h * 0.7) || weit > 2.5 && y < dachUeber(sim, o.x, o.z, 1) + 2) return false; } return luftFrei(sim, z, z.rakete.ab, z.rakete.T, (t, a) => { raketenOrt(z, t, a); a.y = y0 + a.h; }); }
const pilot = (sim, z) => { let b = 0; for (const i of z.opfer) { const w = LEUTE.get(i), k = 0.25 + w.koennen[2] * 0.35 + w.koennen[4] * 0.25 + (w.char ? 0.15 : 0); if (k > b) { b = k; z.pilot = i; } } z.koennen = r2(b); z.opfer.sort((a, c) => (c === z.pilot) - (a === z.pilot)); return true; };

// ---------- Auf Schienen, im Berg, unter Dächern ----------
function zugWo(sim, z, v) {
  const q = sim.zuf, f = sim.fahrten.find((o) => o.art === 'bahn' && sim.takt > o.ab && o.an.length && ['hin', 'zurück'].includes(fahrtOrt(sim, o).teil)); if (!f && !z.test) return false; if (!q.gleis) { for (const u of [v, ...sim.voelker]) if ((q.gleis = sucheGleis(sim, u))) break; if (q.gleis) q.version++; } if (!q.gleis && !f) return false;
  const p = f ? f.weg : q.gleis.p, L = wegLaenge({ weg: p }); let s0 = 0, dir = 1, an; if (f) { const o = fahrtOrt(sim, f); s0 = o.s; dir = o.hin ? 1 : -1; if (dir > 0 ? L - s0 < 12 : s0 < 12) return false; an = f.an.map((i) => LEUTE.get(i)).filter(Boolean); sim.fahrten.splice(sim.fahrten.indexOf(f), 1); z.v = f.v; } else { an = nimm(sim, v, 4); if (!an.length) return false; s0 = min(5, L * 0.2); }
  const s1 = s0 + dir * min(f ? 16 : L * 0.5, dir > 0 ? L - s0 - 3 : s0 - 3); z.zug = { p, s0: r2(s0), s1: r2(s1), dir, ab: sim.takt, T: max(20, round(abs(s1 - s0) / 0.52)) }; z.anz = z.zug.T; const o = zugOrt(sim, z.zug, sim.takt + z.anz); z.x = r2(o.x); z.z = r2(o.z); for (const w of an) rolle(z, w, 'unterwegs', { weg: true }); return true;
}
function grubeWo(sim, z, v, ort) {
  const l = nimm(sim, v, 4), m = ort || v, w = sim.welt; if (!l.length) return false; let best = null, bw = 0.3;
  for (let i = 0; i < 140; i++) { const a = sim.z.bereich(0, 6.283), d = sim.z.bereich(ort ? 0 : 7, ort ? 14 : 32), x = m.x + cos(a) * d, q = m.z + sin(a) * d, h = w.h(x, q), n = w.neigung(x, q) - d * 0.004; if (h < 1.2 || h > 12 || n < bw || n > 1.1 || hausAbstand(sim, x, q) < 3 || wegNah(sim, x, q, 1.5)) continue; bw = n; best = [x, q]; }
  if (!best && z.test) best = platz(sim, m.x, m.z, 5, 20, 2.5); if (!best) return false; [z.x, z.z] = best.map(r2); z.r = r2(bergab(sim, z.x, z.z, 2)); insHaus(z, z, l); if (z.test) for (const p of l) { setzeHin(p, z.x, z.z); z.rollen[p.id].weg = true; } z.anz = z.test ? 14 : 130; return true;
}
// Wer noch nicht drin war, als es einstürzte, steht davor und ruft
const draussen = (z) => { for (const k of drinnen(z)) if (!z.rollen[k].weg) z.rollen[k].r = 'steht'; };
// Graben nach Verschütteten: Jede Hand zählt, aber die Luft wird knapp
function grabe(sim, z) {
  const innen = drinnen(z); if (!innen.length) return; const l = z.helfer.filter((i) => z.rollen[i] && LEUTE.get(i) && !z.rollen[i].pflegt); let k = 0;
  l.forEach((i, j) => { const r = z.rollen[i], frei = z.r === undefined, a = (z.r ?? 0) + (j - (l.length - 1) / 2) * (frei ? 6.283 / l.length : 0.42), d = frei ? 1.9 : 1.6 + (j % 2) * 0.8; Object.assign(r, { x: r2(z.x + cos(a) * d), z: r2(z.z + sin(a) * d), bx: z.x, bz: z.z, pose: 'graebt', graebt: true }); if (r.da) { const q = kraft(LEUTE.get(i), 1); k += q; r.wert += q * 0.01; } });
  z.grab = (z.grab || 0) + 0.0006 + k * 0.00125 * (z.st >= 4 ? 1.5 : 1) * (z.rettung ? 3 : 1); z.atem = (z.atem ?? 1) - 0.00165; z.frei ||= 0;
  const hol = (i, not) => { const w = LEUTE.get(i), a = (z.r ?? sim.z.bereich(0, 6.283)) + 0.8; z.frei++; setzeHin(w, z.x + cos(a) * 2.8, z.z + sin(a) * 2.8); sage(sim, verletze(sim, z, w, not), sim.z.wahl(GERETTET[stufe3(z.st)]), 70); if (innen.length < 2) for (const h of l) z.rollen[h].graebt = false; };
  if (z.grab >= 1 || floor(z.grab * (innen.length + z.frei)) > z.frei) hol(innen[0], klemme(0.75 - z.atem * 0.55 + sim.z.zahl() * 0.1, 0.18, 0.85));
  else if (z.atem <= 0 && sim.takt % 30 === 0) { const i = innen[innen.length - 1]; if (sterbe(sim, z, LEUTE.get(i), 'unfall')) return; hol(i, 0.7); }
}
function werksunfall(sim, z, v, ort, n) { const b = haus(sim, z, v, ort, ['fabrik', 'kraftwerk', 'werkstatt']), l = b && nimm(sim, v, n, b.x, b.z); if (!l?.length) return false; zurTuer(z, b, l, 2.6); z.anz = 90; return true; }
const hatWerk = (sim, v) => haeuser(v, (b) => ['fabrik', 'kraftwerk', 'werkstatt'].includes(b.typ)).length;

// ---------- Suchen und Jagen ----------
function sucheKind(sim, z, t) {
  const k = LEUTE.get(z.opfer[0]), q = haupt(z); if (!k || !q) { z.gefunden = true; return; } if (q.da) q.pose = 'schläft';
  for (const i of z.helfer) {
    const r = z.rollen[i], w = LEUTE.get(i); if (!r || !w) continue;
    if (hypot(w.x - k.x, w.z - k.z) < 4.2 && t > 40) { z.gefunden = true; z.finder = i; r.wert += 5; [z.x, z.z] = [r2(k.x), r2(k.z)]; Object.assign(q, { pose: 'jubel', x: z.x, z: z.z }); Object.assign(r, { pose: 'jubel', x: r2(k.x + 0.8), z: z.z }); sage(sim, q, sim.z.wahl(GERETTET[stufe3(z.st)]), 80); return; }
    if (r.da || !r.sucht) { r.sucht = true; const a = sim.z.bereich(0, 6.283), nah = sim.z.chance(0.3 + t * 0.0012), m = nah ? k : w, d = nah ? sim.z.bereich(0, 7) : sim.z.bereich(6, 14), x = m.x + cos(a) * d, zz = m.z + sin(a) * d; if (wegFrei(sim, x, zz) && sim.welt.drin(x, zz)) { Object.assign(r, { x: r2(x), z: r2(zz), da: false }); if (sim.z.chance(0.5)) sage(sim, r, satz(sim.z.wahl(TEXT.kindfund.ruf[stufe3(z.st)]), { E: k.name }), 50); } }
  }
}
const jaeger = (z) => Object.keys(z.rollen).map(Number).filter((i) => z.rollen[i].jagt || z.helfer.includes(i));
function jage(sim, z, t) {
  const q = z.tier; q.px = q.x; q.pz = q.z; let nx = 0, nz = 0, nah = 0;
  for (const i of jaeger(z)) { const w = LEUTE.get(i), r = z.rollen[i]; if (!w) continue; const a = i * 2.4 + t * 0.01, d = hypot(q.x - w.x, q.z - w.z) || 1; Object.assign(r, { x: r2(q.x + cos(a) * 1.1), z: r2(q.z + sin(a) * 1.1), bx: q.x, bz: q.z, eile: true }); if (d < 5) { nx += (q.x - w.x) / d / d; nz += (q.z - w.z) / d / d; } if (d < 1.9) { nah++; if (r.wert !== undefined) r.wert += 0.1; } }
  q.mut -= nah * 0.006 + 0.0012; if (q.mut <= 0) { z.gefunden = true; return; } if (t % 130 > 95 || !(nx || nz) && t % 60 > 25) return; const a = nx || nz ? atan2(nz, nx) : q.r + (sim.z.zahl() - 0.5);
  for (const e of [0, 0.7, -0.7, 1.5, -1.5, 2.6]) { const x = q.x + cos(a + e) * 0.27, zz = q.z + sin(a + e) * 0.27; if (wegFrei(sim, x, zz) && sim.welt.drin(x, zz) && hausAbstand(sim, x, zz) > 1.3) { q.x = x; q.z = zz; q.r = a + e; break; } } z.x = r2(q.x); z.z = r2(q.z);
}
function vogeljagd(sim, z) {
  const q = z.tier, l = jaeger(z); if (sim.takt - q.seit > 62) { q.i = (q.i + 1) % z.punkte.length; q.seit = sim.takt; } const p = z.punkte[q.i]; [z.x, z.z] = p; let da = 0;
  l.forEach((i, k) => { const r = z.rollen[i], a = k / l.length * 6.283 + 0.4; Object.assign(r, { x: r2(p[0] + cos(a) * 2.5), z: r2(p[1] + sin(a) * 2.5), bx: p[0], bz: p[1], eile: true, pose: r.da ? 'winkt' : null }); if (r.da) { da++; if (r.wert !== undefined) r.wert += 0.01; } }); q.zahm = (q.zahm || 0) + da * 0.0035; if (q.zahm >= 1) z.gefunden = true;
}
// Am Ufer stehen, Blick aufs Wasser
function amUfer(sim, z, v, pose) { const u = uferBei(sim, v.x, v.z, 60), l = u && nimm(sim, v, 1, u[0], u[1]); if (!l?.length) return null; [z.x, z.z, z.r] = u; const c = cos(u[2]), s = sin(u[2]); rolle(z, l[0], 'steht', { x: u[0], z: u[1], bx: r2(u[0] + c * 5), bz: r2(u[1] + s * 5), pose }); z.anz = 170; return l[0]; }

// ---------- Alle Arten ----------
// kl: Unglück, Glück, Komik. ab/bis: Zeitstufen. anz: Dauer der Anzeichen, max: längste Reaktion, nach: wie lange der Ausgang zu sehen ist, hilf: gewünschte Helfer
// mittel: braucht eine solche Fahrt. see: Rettung aus dem Wasser. feuer: kann brennen. laut: erschreckt die Umgebung selbst. allein: Helfer sind nicht nötig
// wo: sucht Ort und Beteiligte, liefert false, wenn es gerade nicht geht. frueh: Ereignis, sobald das gilt. los: das Ereignis. lauf: jeden Takt der Reaktion. ende: letzte Wirkung
const D = (kl, gross, ab, bis, anz, maxi, nach, hilf, m) => ({ kl, gross: !!gross, ab, bis, anz, max: maxi, nach, hilf, ...m });
export const ZUFAELLE = {
  // ---------- Unglück, klein ----------
  tiersturz: D('u', 0, 0, 7, 8, 90, 260, 0, {
    tier: true, still: true, gaffer: 0, allein: true,
    wo(sim, z) { const l = sim.wesen.filter((w) => w.volk < 0 && !w.tot && w.form === 4 && !w.art && sim.welt.h(w.x, w.z) > 1 && (z.test || sim.welt.neigung(w.x, w.z) > 0.3)); if (!l.length) return false; const w = sim.z.wahl(l); z.x = r2(w.x); z.z = r2(w.z); z.tierId = w.id; z.A = `Ein Tier der Art „${sim.arten.find((a) => a.id === w.sippe)?.name || 'Säugetier'}“`; return true; },
    // Nur zu sehen, ohne Wirkung auf das Leben des Tiers: Schon ein Schubs zur falschen Zeit ändert sonst den Lauf der Evolution
    los() {}, lauf(sim, z) { const w = sim.wesen.find((o) => o.id === z.tierId); if (w) { z.x = r2(w.x); z.z = r2(w.z); } }, fertig: (sim, z) => sim.takt - z.pt > 40,
  }),
  astbruch: D('u', 0, 0, 7, 24, 420, 90, 3, { wo(sim, z, v, ort) { const l = personOrt(sim, z, v, ort); if (!l) return false; rolle(z, l[0], 'steht'); return true; }, los: (sim, z) => trifft(sim, z, 9, 0.4, 0.65) }),
  flosskenter: D('u', 0, 0, 0, 12, 620, 90, 4, { grund: 'ertrunken', see: true, wo: (sim, z, v, ort) => seeunfall(sim, z, v, ort, ['floss'], 2, 5, 13), los: (sim, z) => insWasser(sim, z, 1.4), kann: (sim) => sim.fahrten.some((f) => f.art === 'floss') }),
  bootkenter: D('u', 0, 1, 7, 12, 640, 90, 4, { grund: 'ertrunken', see: true, wo: (sim, z, v, ort) => seeunfall(sim, z, v, ort, ['boot'], 2, 5, 20), los: (sim, z) => insWasser(sim, z, 1.5), kann: (sim) => sim.fahrten.some((f) => f.art === 'boot') }),
  brunnen: D('u', 0, 1, 5, 50, 460, 100, 5, { kann: (sim, v) => haeuser(v, (b) => b.typ === 'brunnen' || b.typ === 'markt').length || (v.stufe || 0) < 4, wo(sim, z, v, ort) { const p = hausMit(sim, z, v, ort, v.haeuser.some((q) => q.typ === 'brunnen') ? ['brunnen'] : ['markt', 'feuer'], 3); if (!p) return false; zurTuer(z, p[0], p[1], 2); return true; }, los: (sim, z) => trifft(sim, z, 8, 0.3, 0.5) }),
  muehlenfluegel: D('u', 0, 2, 5, 60, 420, 160, 5, { kann: (sim, v) => haeuser(v, (b) => b.typ === 'muehle' || b.typ === 'windrad').length, wo(sim, z, v, ort) { const [b, l] = hausMit(sim, z, v, ort, ['muehle', 'windrad'], 1) || [], p = b && platz(sim, b.x, b.z, 4, 8, 1.6); if (!p) return false; z.von = [b.x, b.z]; [z.x, z.z] = p; rolle(z, l[0], 'steht', { x: p[0], z: p[1] }); return true; }, los: (sim, z) => trifft(sim, z, 7, 0.45, 0.7) }),
  dacheinsturz: D('u', 0, 1, 5, 60, 520, 130, 6, { wo(sim, z, v, ort) { const b = haus(sim, z, v, ort, ['haus', 'speicher', 'schule', 'tempel']), l = b && nimm(sim, v, sim.z.chance(0.4) ? 2 : 1, b.x, b.z); if (!l?.length) return false; insHaus(z, b, l); return true; }, los(sim, z) { const b = hausVon(sim, z.b); if (b) { b.bau = 0.3; sim.gebaeudeVersion++; sim.signal('einsturz', b.x, b.z); } z.schutt = 1; draussen(z); }, lauf: grabe, fertig: (sim, z) => !drinnen(z).length }),
  geruest: D('u', 0, 1, 6, 60, 420, 110, 4, { kann: (sim, v) => v.haeuser.some((b) => b.bau < 1 && b.bau > 0.2 && !b.ruine), wo(sim, z, v) { const l = v.haeuser.filter((b) => b.bau < 1 && b.bau > 0.2 && !b.ruine), b = l.length ? sim.z.wahl(l) : z.test ? sim.z.wahl(v.haeuser) : null; let p = b && nimm(sim, v, 2, b.x, b.z, NAH); if (!p?.length && z.test) p = nimm(sim, v, 2, b.x, b.z); if (!p?.length) return false; z.x = b.x; z.z = b.z; z.b = b.id; zurTuer(z, b, p, 1.6); return true; }, los(sim, z) { trifft(sim, z, 5, 0.4, 0.68); z.schutt = 1; sim.signal('einsturz', z.x, z.z); } }),
  autounfall: D('u', 0, 5, 5, 26, 460, 170, 4, {
    wagen: ['rettung'],
    wo(sim, z, v, ort) { const l = nimm(sim, v, 3); if (l.length < 2) return false; let p = null; const w = ort ? [] : (v.wege || []).filter((s) => s.stufe > 1 && s.art !== 'bruecke' && hypot(s.a[0] - s.b[0], s.a[1] - s.b[1]) > 2 && sim.welt.h((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2) > 0.6); if (w.length) { const s = sim.z.wahl(w); p = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]; z.r = r2(atan2(s.b[1] - s.a[1], s.b[0] - s.a[0])); } else { const m = ort || v; p = platz(sim, m.x, m.z, ort ? 0 : 3, ort ? 8 : 18, 2.4); z.r = r2(sim.z.bereich(0, 6.283)); } if (!p) return false; [z.x, z.z] = p.map(r2); for (const q of l) rolle(z, q, 'unterwegs', { weg: true }); return true; },
    los(sim, z) { raus(sim, z, 1.5, 2.3); trifft(sim, z, 6, 0.25, 0.6); },
  }),
  gleiterkollision: D('u', 0, 6, 7, 26, 460, 160, 4, { wagen: ['rettung'], wo(sim, z, v, ort) { const l = nimm(sim, v, 2), m = ort || v, p = platz(sim, m.x, m.z, ort ? 0 : 4, ort ? 8 : 18, 2.2); if (!p || !l.length) return false; [z.x, z.z] = p; z.r = r2(sim.z.bereich(0, 6.283)); for (const w of l) rolle(z, w, 'unterwegs', { weg: true }); return true; }, los(sim, z) { raus(sim, z, 1.4, 2.6); trifft(sim, z, 7, 0.3, 0.6); } }),
  // ---------- Unglück, groß ----------
  hausbrand: D('u', 1, 0, 7, 56, 340, 220, 12, {
    grund: 'brand', wagen: ['feuerwehr'], feuer: true, kann: (sim, v) => v.pop >= 24 && haeuser(v).length >= 6,
    wo(sim, z, v, ort) { const b = haus(sim, z, v, ort, ['haus', 'speicher', 'werkstatt', 'schule', 'tempel', 'rathaus']); if (!b) return false; insHaus(z, b, nimm(sim, v, 1 + sim.z.ganz(v.pop > 250 ? 9 : v.pop > 90 ? 6 : 3), b.x, b.z, 30)); return true; },
    los(sim, z) { const b = hausVon(sim, z.b); if (b) brenne(z, b, z.blitz || z.st > 3 ? 0.4 : 0.22); for (const k of drinnen(z)) if (!z.rollen[k].weg || sim.z.chance(0.35)) { const a = k * 1.7; Object.assign(z.rollen[k], { r: 'steht', weg: false, eile: true, x: r2(z.x + cos(a) * 5), z: r2(z.z + sin(a) * 5), bx: z.x, bz: z.z, pose: null }); sage(sim, z.rollen[k], ruftAus(sim, z), 70); } },
  }),
  schiffbruch: D('u', 1, 2, 4, 40, 860, 200, 9, { grund: 'ertrunken', see: true, mittel: 'segler', mittel4: 'dampfer', wo: (sim, z, v, ort) => seeunfall(sim, z, v, ort, ['segler', 'dampfer'], 5, 9, 24), los(sim, z) { insWasser(sim, z, 2.8); beiboot(sim, z); } }),
  frachter: D('u', 1, 5, 7, 50, 900, 260, 8, { grund: 'ertrunken', see: true, mittel: 'frachter', wo(sim, z, v, ort) { z.ladung = sim.z.ganz(LADUNG.length); [z.A, , z.B] = LADUNG[z.ladung]; return seeunfall(sim, z, v, ort, ['frachter'], 4, 9, 24); }, los(sim, z) { insWasser(sim, z, 3); beiboot(sim, z); } }),
  kesselexplosion: D('u', 1, 4, 5, 50, 340, 220, 12, { grund: 'brand', wagen: ['feuerwehr'], laut: true, feuer: true, kann: hatWerk, wo: (sim, z, v, ort) => werksunfall(sim, z, v, ort, 3), los(sim, z) { trifft(sim, z, 8, 0.35, 0.72, 1.6); const b = hausVon(sim, z.b); if (b) brenne(z, b, 0.5); z.schutt = 1; ruf(sim, z, 34, 'flucht', null, 14); } }),
  gasexplosion: D('u', 1, 5, 6, 60, 340, 220, 12, {
    grund: 'brand', wagen: ['feuerwehr', 'rettung'], laut: true, feuer: true,
    wo(sim, z, v, ort) { const b = haus(sim, z, v, ort, ['haus'], 3), l = b && nimm(sim, v, 3, b.x, b.z); if (!l?.length) return false; zurTuer(z, b, l.slice(1), 2.4); insHaus(z, b, l.slice(0, 1)); return true; },
    los(sim, z) { const b = hausVon(sim, z.b); if (b) { b.bau = 0.55; sim.gebaeudeVersion++; sim.signal('einsturz', b.x, b.z); brenne(z, b, 0.4); } z.schutt = 1; trifft(sim, z, 7, 0.3, 0.65, 0.8); ruf(sim, z, 34, 'flucht', null, 14); },
  }),
  zugunglueck: D('u', 1, 4, 6, 70, 400, 260, 10, { wagen: ['rettung'], mittel: 'bahn', wo: zugWo, los(sim, z) { raus(sim, z, 1.4, 3.2); trifft(sim, z, 12, 0.3, 0.75); z.schutt = 1; } }),
  grubenunglueck: D('u', 1, 3, 5, 40, 860, 200, 12, { wo: grubeWo, los(sim, z) { z.schutt = 1; draussen(z); }, lauf: grabe, fertig: (sim, z) => !drinnen(z).length }),
  luftschiffbrand: D('u', 1, 4, 4, 100, 340, 240, 11, { grund: 'brand', feuer: true, laut: true, mittel: 'luftschiff', wo: (sim, z, v, ort) => luftnot(sim, z, v, ort, 'luftschiff', false), los(sim, z) { raus(sim, z, 3.2, 5.2); trifft(sim, z, 9, 0.3, 0.75); brenneFrei(z, z.x, z.z, 0.95, 3, 1.5); ruf(sim, z, 36, 'flucht', null, 14); } }),
  flugzeugabsturz: D('u', 1, 5, 6, 100, 380, 300, 13, {
    grund: 'unfall', feuer: true, laut: true, wagen: ['feuerwehr', 'rettung'], mittel: 'flugzeug', wo: (sim, z, v, ort) => luftnot(sim, z, v, ort, 'flugzeug', false) && pilot(sim, z),
    // Ob es eine Bruchlandung oder ein Absturz wird, hängt am Können im Cockpit und am Wetter
    los(sim, z) { const r = z.flug.p1[3]; z.heil = z.koennen + sim.z.zahl() * 0.5 - (sim.sturm || 0) * 0.3 - (sim.nass || 0) * 0.1 > 0.72; raus(sim, z, 2.6, 4.4); trifft(sim, z, 9, z.heil ? 0.2 : 0.45, z.heil ? 0.45 : 0.8); brenneFrei(z, z.x - cos(r) * 0.9, z.z - sin(r) * 0.9, z.heil ? 0.35 : 0.8, 4, 1.2); ruf(sim, z, 38, 'flucht', null, 14); },
  }),
  notwasserung: D('u', 1, 5, 6, 100, 860, 240, 9, { grund: 'ertrunken', see: true, mittel: 'flugzeug', wo: (sim, z, v, ort) => (sim.ort === null || z.test) && luftnot(sim, z, v, ort, 'flugzeug', true) && pilot(sim, z), los(sim, z) { insWasser(sim, z, 1.4); for (const k in z.rollen) if (z.rollen[k].r === 'schwimmt') { z.rollen[k].kraft += 0.5; z.rollen[k].fluegel = true; } } }),
  raketenfehlstart: D('u', 1, 6, 7, 70, 340, 260, 10, {
    grund: 'unfall', wagen: ['feuerwehr'], feuer: true, laut: true, allein: true, kann: (sim, v) => haeuser(v, (b) => b.typ === 'startrampe').length,
    wo(sim, z, v, ort) { const b = haeuser(v, (q) => q.typ === 'startrampe')[0]; if (b) { z.x = b.x; z.z = b.z; z.b = b.id; } else { const m = ort || v, p = z.test && (platz(sim, m.x, m.z, ort ? 0 : 8, ort ? 8 : 24, 3) || platz(sim, m.x, m.z, 8, 50, 2.2)); if (!p) return false; [z.x, z.z] = p; } for (let i = 0; i < 60; i++) { z.rakete = { ab: sim.takt + 34, r: r2(sim.z.bereich(0, 6.283)), T: max(34, 46 + sim.z.ganz(30) - i), ...(i > 25 && { k: i > 45 ? 0.85 : 0.6 }) }; /* steht ein Berg im Weg, kippt sie später */ if (raketeFrei(sim, z)) break; } z.anz = 34 + z.rakete.T; for (const w of nimm(sim, v, 2, z.x, z.z)) { const a = sim.z.bereich(0, 6.283); rolle(z, w, 'steht', { x: r2(z.x + cos(a) * 9), z: r2(z.z + sin(a) * 9), bx: z.x, bz: z.z }); } return true; },
    los(sim, z) { const trifftEs = sim.z.chance(0.45); z.opfer.slice().forEach((i, k) => { const w = LEUTE.get(i); if (!w) return; if (!k && trifftEs) verletze(sim, z, w, 0.4 + sim.z.zahl() * 0.3); else { z.rollen[i].r = 'gaffer'; z.opfer = z.opfer.filter((q) => q !== i); } }); const b = hausVon(sim, z.b); if (b) brenne(z, b, 0.35); else brenneFrei(z, z.x, z.z, 0.4, 5); z.schutt = 1; ruf(sim, z, 44, 'flucht', null, 14); },
  }),
  chemieunfall: D('u', 1, 5, 7, 40, 400, 220, 9, { grund: 'unfall', laut: true, wagen: ['feuerwehr', 'rettung'], kann: hatWerk, wo(sim, z, v, ort) { z.wolke = sim.z.ganz(WOLKE.length); [z.A, , z.B] = WOLKE[z.wolke]; return werksunfall(sim, z, v, ort, 3); }, los(sim, z) { z.leck = 1; trifft(sim, z, 8, 0.3, 0.55); ruf(sim, z, 30, 'flucht', null, 12); }, lauf(sim, z) { const l = ring(sim, z, 3, 'spritzt'); z.leck = max(0, z.leck - 0.0012 - l.reduce((s, i) => s + kraft(LEUTE.get(i), 2), 0) * 0.0016); }, fertig: (sim, z) => z.leck <= 0 }),
  // ---------- Glück ----------
  schatzfund: D('g', 0, 0, 7, 60, 130, 70, 3, { wo(sim, z, v, ort) { const l = personOrt(sim, z, v, ort); if (!l) return false; rolle(z, l[0], 'steht', { pose: 'graebt', bx: z.x + 1, bz: z.z }); z.A = sim.z.wahl(z.st < 1 ? SCHATZ0 : SCHATZ); return true; }, los(sim, z) { const r = haupt(z); if (r) { r.pose = 'jubel'; sage(sim, r, ruftAus(sim, z), 90); } freudig(sim, z); }, lauf: (sim, z) => { ring(sim, z, 1.8, null); }, fertig: kurz, ende(sim, z) { const v = sim.volk(z.v); if (v) { v.nahrung += 2 + v.pop * 0.08; v.stimmung = klemme(v.stimmung + 0.02); } } }),
  flaschenpost: D('g', 0, 2, 7, 70, 130, 70, 3, { wo(sim, z, v) { z.A = sim.z.wahl(FLASCHE); return !!amUfer(sim, z, v, null); }, frueh: ankunft, los(sim, z) { const r = haupt(z); if (r) { r.pose = 'haelt'; sage(sim, r, ruftAus(sim, z), 90); } freudig(sim, z); }, lauf: (sim, z) => { ring(sim, z, 1.7, null, z.r + 3.14); }, fertig: kurz, ende: stimmung(0.02) }),
  kindfund: D('g', 0, 0, 7, 50, 620, 90, 6, {
    wo(sim, z, v) { const l = suche(sim, 8, v.x, v.z, 60, (w) => !w.tot && w.volk === v.id && w.koennen && !w.krank && w.alter < 170 && w.linie !== 1 && !BELEGT.has(w.id)); if (!l.length && z.test) l.push(...nimm(sim, v, 1)); const p = platz(sim, v.x, v.z, 14, 30, 4) || platz(sim, v.x, v.z, 8, 30, 2); if (!l.length || !p) return false; [z.x, z.z] = [r2(v.x), r2(v.z)]; rolle(z, sim.z.wahl(l), 'steht', { x: p[0], z: p[1] }); z.anz = 120; return true; },
    los: (sim, z) => ruf(sim, z, 26), lauf: sucheKind, fertig: (sim, z) => z.gefunden, ende(sim, z) { const k = LEUTE.get(z.opfer[0]); if (k) k.angst *= 0.4; stimmung(0.025)(sim, z); },
  }),
  versehen: D('g', 0, 0, 7, 70, 150, 110, 3, { wo(sim, z, v, ort) { const b = haus(sim, z, v, ort, ['werkstatt', 'schule', 'haus', 'fabrik']) || v.haeuser[0], l = b && nimm(sim, v, 1, b.x, b.z); if (!l?.length) return false; zurTuer(z, b, l, 2); const r = haupt(z); z.x = r.x; z.z = r.z; z.A = sim.z.wahl(ERFINDUNG[z.st < 1 ? 0 : z.st < 4 ? 1 : z.st < 6 ? 2 : 3]); return true; }, los(sim, z) { const r = haupt(z); if (r) { r.pose = 'haelt'; r.russ = true; sage(sim, r, ruftAus(sim, z), 90); } freudig(sim, z); }, lauf: (sim, z) => { ring(sim, z, 1.8, null); }, fertig: kurz, ende(sim, z) { const v = sim.volk(z.v), w = LEUTE.get(z.opfer[0]); if (v) v.wissen += 1 + v.wissen * 0.0025; if (w) w.koennen[2] = klemme(w.koennen[2] + 0.1); } }),
  letztesekunde: D('g', 0, 0, 7, 50, 120, 90, 0, {
    wo(sim, z, v, ort) { const l = personOrt(sim, z, v, ort); if (!l) return false; const h = nimm(sim, v, 1, l[0].x, l[0].z, 20).find((w) => w !== l[0]); z.r = r2(bergab(sim, z.x, z.z, 9) + Math.PI); rolle(z, l[0], 'steht'); if (h) rolle(z, h, 'helfer', { wert: 3, eile: true, x: r2(z.x + cos(z.r + 1.57) * 1.5), z: r2(z.z + sin(z.r + 1.57) * 1.5) }); return true; },
    los(sim, z) { const w = LEUTE.get(z.opfer[0]), r = haupt(z), h = z.rollen[z.helfer[0]]; if (!r || !w) return; r.pose = 'sitzt'; if (h?.da) { const x = z.x + cos(z.r + 1.57) * 2.2, q = z.z + sin(z.r + 1.57) * 2.2; if (wegFrei(sim, x, q)) Object.assign(r, { x: r2(x), z: r2(q), eile: true }); h.pose = 'sitzt'; } else if (h) { z.helfer = []; h.r = 'gaffer'; } z.knapp = !!h?.da; sage(sim, r, sim.z.wahl(GERETTET[stufe3(z.st)]), 80); }, fertig: kurz, ende(sim, z) { if (!z.helfer.length) z.weg = true; const w = LEUTE.get(z.opfer[0]); if (w && z.helfer[0]) w.freund = z.helfer[0]; },
  }),
  riesenfisch: D('g', 0, 0, 7, 60, 420, 110, 7, {
    wo: (sim, z, v) => { z.zug0 = 0; return !!amUfer(sim, z, v, 'zieht'); }, frueh: ankunft, los: (sim, z) => ruf(sim, z, 24),
    lauf(sim, z, t) { const c = cos(z.r), s = sin(z.r); let k = 0; z.helfer.filter((i) => z.rollen[i]).forEach((i, j) => { const r = z.rollen[i]; Object.assign(r, { x: r2(z.x - c * (0.8 + j * 0.7)), z: r2(z.z - s * (0.8 + j * 0.7)), bx: z.x + c * 5, bz: z.z + s * 5, pose: 'zieht' }); if (r.da) { r.wert += 0.01; k += kraft(LEUTE.get(i), 0); } }); z.zug0 = klemme(z.zug0 + 0.0011 + k * 0.0021 - (t > 200 ? 0.0016 : 0)); if (t > 330 && z.zug0 < 0.8) z.weg = true; },
    fertig: (sim, z) => z.zug0 >= 1 || z.weg, ende(sim, z) { const v = sim.volk(z.v); if (v && !z.weg) { v.nahrung += 5 + v.pop * 0.15; v.stimmung = klemme(v.stimmung + 0.03); } },
  }),
  delfin: D('g', 0, 1, 7, 20, 420, 80, 0, {
    see: true, allein: true, wo(sim, z, v) { const a = anleger(sim, v), l = a && nimm(sim, v, 1, a.x, a.z, 40); if (!l?.length) return false; z.x = r2(a.x + cos(a.r) * 5); z.z = r2(a.z + sin(a.r) * 5); if (sim.welt.h(z.x, z.z) > -0.8) return false; rolle(z, l[0], 'steht', { x: r2(a.land[0]), z: r2(a.land[1]) }); z.ufer = [r2(a.land[0]), r2(a.land[1]), r2(a.r)]; z.anz = 150; return true; }, frueh: ankunft,
    los(sim, z) { const w = LEUTE.get(z.opfer[0]), r = haupt(z); if (!r) return; Object.assign(r, { r: 'schwimmt', kraft: 1, nixe: true }); setzeHin(w, z.x, z.z); sage(sim, r, ruftAus(sim, z), 120); }, ende: stimmung(0.02),
  }),
  // ---------- Komik ----------
  jagdgrube: D('k', 0, 0, 1, 70, 420, 80, 4, {
    wo(sim, z, v, ort) { const l = nimm(sim, v, 1, ort?.x, ort?.z, 70), m = ort || v, p = platz(sim, m.x, m.z, ort ? 0 : 7, ort ? 8 : 18, 2.6); if (!l.length || !p) return false; [z.x, z.z] = p; rolle(z, l[0], 'steht', { pose: 'graebt', x: r2(p[0] + 0.9), z: p[1], bx: p[0], bz: p[1] }); z.anz = 170; return true; }, frueh: ankunft,
    los(sim, z) { const r = haupt(z); if (r) { Object.assign(r, { x: z.x, z: z.z, pose: 'grube', eile: true, bx: z.x + 1, bz: z.z }); sage(sim, r, ruftAus(sim, z), 120); } z.tief = 1; freudig(sim, z); }, lauf(sim, z) { const n = ring(sim, z, 1.5, 'zieht'); z.tief -= 0.0022 + n.reduce((s, i) => s + kraft(LEUTE.get(i), 4), 0) * 0.004; }, fertig: (sim, z) => z.tief <= 0, ende(sim, z) { const r = haupt(z); if (r) { r.x = r2(z.x + 1.3); r.pose = null; } },
  }),
  bienen: D('k', 0, 0, 7, 40, 260, 70, 0, {
    gaffer: 5, allein: true, wo(sim, z, v, ort) { const l = personOrt(sim, z, v, ort); if (!l) return false; rolle(z, l[0], 'steht', { pose: 'reckt' }); z.bx = z.x; z.bz = z.z; return true; }, los(sim, z) { const r = haupt(z); if (r) { r.pose = 'flieht'; r.eile = true; } z.runde = 0; freudig(sim, z, 5); },
    lauf(sim, z, t) { const w = LEUTE.get(z.opfer[0]), r = haupt(z); if (!r || !w) return; if (r.da || t % 45 === 0) { if (z.runde < 5) { const a = z.runde * 1.35 + z.id; Object.assign(r, { x: r2(z.bx + cos(a) * 6), z: r2(z.bz + sin(a) * 6), bx: undefined, da: false }); z.runde++; if (z.runde % 2) sage(sim, r, ruftAus(sim, z), 40); } else z.gefunden = true; } z.x = r2(w.x); z.z = r2(w.z); }, fertig: (sim, z) => z.gefunden,
  }),
  karren: D('k', 0, 1, 3, 40, 420, 90, 5, {
    wo(sim, z, v, ort) { const l = nimm(sim, v, 1, ort?.x, ort?.z), m = ort || v, p = platz(sim, m.x, m.z, ort ? 0 : 4, ort ? 8 : 20, 3.2) || platz(sim, m.x, m.z, 0, 18, 2); if (!l.length || !p) return false; [z.x, z.z] = p; const a = bergab(sim, z.x, z.z, 4); z.r = r2(a); rolle(z, l[0], 'steht', { pose: 'schiebt', x: r2(z.x - cos(a) * 0.9), z: r2(z.z - sin(a) * 0.9), bx: z.x, bz: z.z }); z.anz = 150; return true; }, frueh: ankunft,
    los(sim, z) { const r = haupt(z); if (r) { r.pose = 'jammert'; sage(sim, r, ruftAus(sim, z), 90); } z.kohl = 1; freudig(sim, z, 3); }, lauf(sim, z) { z.kohl -= 0.0016 + ring(sim, z, 4.5, 'hebt', z.r).length * 0.0022; }, fertig: (sim, z) => z.kohl <= 0,
  }),
  kuhflucht: D('k', 0, 1, 5, 20, 520, 70, 4, { kann: (sim, v) => haeuser(v, (b) => b.typ === 'vieh').length, wo(sim, z, v) { const b = haeuser(v, (q) => q.typ === 'vieh')[0] || (z.test ? v.haeuser[0] : null), l = b && nimm(sim, v, 1, b.x, b.z); if (!l?.length) return false; [z.x, z.z] = [b.x, b.z]; z.tier = { art: 'kuh', x: b.x + 1.8, z: b.z + 1.2, px: b.x + 1.8, pz: b.z + 1.2, r: 0, mut: 1 }; zurTuer(z, b, l, 2.6); return true; }, los(sim, z) { const r = haupt(z); if (r) { r.jagt = true; sage(sim, r, ruftAus(sim, z), 90); } freudig(sim, z); }, lauf: jage, fertig: (sim, z) => z.gefunden }),
  papagei: D('k', 0, 1, 7, 20, 460, 70, 3, { wo(sim, z, v) { const l = haeuser(v); if (l.length < 2) return false; z.punkte = Array.from({ length: 6 }, () => { const b = sim.z.wahl(l); return [b.x, b.z, b.id]; }); [z.x, z.z] = z.punkte[0]; const p = nimm(sim, v, 1, z.x, z.z); if (!p.length) return false; z.tier = { art: 'papagei', i: 0, seit: sim.takt }; zurTuer(z, { x: z.x, z: z.z, rot: 0 }, p, 2.6); return true; }, los(sim, z) { const r = haupt(z); if (r) { r.jagt = true; sage(sim, r, ruftAus(sim, z), 90); } freudig(sim, z); }, lauf: vogeljagd, fertig: (sim, z) => z.gefunden }),
  torte: D('k', 0, 3, 7, 90, 220, 90, 5, {
    wo(sim, z, v, ort) { const l = personOrt(sim, z, v, ort), p = l && (platz(sim, z.x, z.z, 5, 14, 3) || platz(sim, z.x, z.z, 5, 14, 1.8)); if (!p) return false; rolle(z, l[0], 'steht', { pose: 'traegt', x: p[0], z: p[1] }); [z.x, z.z] = p; return true; }, frueh: ankunft,
    los(sim, z) { const w = LEUTE.get(z.opfer[0]), r = haupt(z); if (w && r) { z.x = r2(w.x + cos(w.r) * 0.7); z.z = r2(w.z + sin(w.r) * 0.7); Object.assign(r, { x: r2(w.x), z: r2(w.z), bx: z.x, bz: z.z, pose: 'jammert' }); sage(sim, r, ruftAus(sim, z), 70); } freudig(sim, z); }, lauf: (sim, z) => { ring(sim, z, 1.1, 'hebt'); }, fertig: kurz,
  }),
  stromausfall: D('k', 0, 4, 6, 6, 620, 60, 4, { kann: (sim, v) => kann(v, 'Elektrizität'), wo(sim, z, v, ort) { const b = haus(sim, z, v, ort, ['kraftwerk', 'fabrik', 'windrad', 'rathaus']), l = b && nimm(sim, v, 1, b.x, b.z); if (!l?.length) return false; zurTuer(z, b, l, 2.2); z.strom = 1; return true; }, los: (sim, z) => ruf(sim, z, 40, 'staunen', null, 12), lauf(sim, z) { z.strom -= 0.0016 + ring(sim, z, 2.3, 'graebt').reduce((s, i) => s + kraft(LEUTE.get(i), 2), 0) * 0.0021; }, fertig: (sim, z) => z.strom <= 0 }),
  roboter: D('k', 0, 6, 7, 10, 420, 60, 2, {
    kann: (sim) => sim.wesen.some((w) => w.linie === 1), wo(sim, z, v, ort) { const m = ort || v, l = suche(sim, 6, m.x, m.z, 120, (w) => !w.tot && w.linie === 1 && w.koennen && !BELEGT.has(w.id) && sim.welt.h(w.x, w.z) > sim.welt.meer + 0.2); if (!l.length && z.test) l.push(...nimm(sim, v, 1)); if (!l.length) return false; const w = sim.z.wahl(l); z.x = r2(w.x); z.z = r2(w.z); rolle(z, w, 'steht', { pose: 'tanzt' }); return true; },
    los(sim, z) { sage(sim, haupt(z), 'Darf ich bitten? Darf ich bitten? Darf ich bitten?', 120); z.walzer = 1; freudig(sim, z, 3); }, lauf(sim, z) { z.walzer -= 0.0022 + ring(sim, z, 1.4, null).length * 0.012; }, fertig: (sim, z) => z.walzer <= 0, ende(sim, z) { const r = haupt(z); if (r) r.pose = null; },
  }),
};
export const ZUFALL_ARTEN = Object.keys(ZUFAELLE);
