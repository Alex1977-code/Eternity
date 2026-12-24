// Menschen im Bild: Jede Figur ist genau ein Mensch der Simulation. Hier werden Aussehen, Haltung, Geräte und Detailstufe zusammengeführt.
// Je Bild entsteht kein Speicher: Zustände, Matrizen und Werte werden wiederverwendet.
import * as THREE from 'three';
import { trocken, verschuettet } from './wille.js';
import { U, kruemmung } from './gemeinsam.js';
import { hangHoehe } from './unterbau.js';
import { schein } from './schein.js';
import { tracht, trachtschritte } from './menschen.js';
import { Instanzen } from './instanzen.js';
import { HAAR, HUT, GERAET, geraet } from './zubehoer.js';
import { POSE, W, WERTE, AUS_ZUFALL, hueftHoehe, tun, imHaus, stufe } from './haltung.js';
import { kleide, schluessel, wuchs, kindskopf } from './aussehen.js';
import { brueckenHoehe } from '../sim/siedlung.js';
import { gehe } from './gang.js'; import { inSchritten, arbeite } from './koerper.js';
import { GUETE } from './guete.js'; import { Raum } from './raum.js'; import { kartenstand } from '../sim/wege.js';
import { I } from '../sim/persoenlichkeit.js';

const { clamp, smoothstep } = THREE.MathUtils, { sin, cos, abs, min, max, PI, hypot, atan2, floor } = Math, TAU = PI * 2;
// Ab welcher Höhe in Bildpunkten die feine und die mittlere Fassung gezeigt wird, und wie viele feine höchstens
// Wer das Bild füllt (ab gross Bildpunkten), bekommt die Porträtfassung
const GRENZE = GUETE.fein <= 1 ? { nah: 74, mittel: 25, zahl: 170, gross: 190, portraets: 14 } : GUETE.fein < 1.2 ? { nah: 96, mittel: 32, zahl: 110, gross: 210, portraets: 8 } : GUETE.fein < 1.5 ? { nah: 96, mittel: 32, zahl: 70, gross: 210, portraets: 6 } : { nah: 150, mittel: 46, zahl: 34, gross: 1e9, portraets: 0 };
const P = new Float32Array(WERTE), D = new Float32Array(WERTE), C = new THREE.Color(), KRANK = [0.2, 0.32, 0.03], HELL = [1.6, 1.3, 0.7];
// Wer das sagt, bewegt den Mund; wer schläft, hat die Augen zu. Gehört in die Zahl fForm des Shaders (gang.js)
const formzahl = (bauch, kopf, schulter, lid, mund, muster) => floor(clamp(bauch, 0, 1) * 15.99) + floor(clamp(kopf, 0, 1) * 15.99) * 16 + floor(clamp(schulter, 0, 1) * 15.99) * 256 + floor(clamp(lid, 0, 1) * 15.99) * 4096 + floor(clamp(mund, 0, 1) * 3.99) * 65536 + muster * 262144;
// Eigenart des Gangs für den Shader (gang.js: eigenart): iBew.z = Rumpf in 1/200 rad, darüber Armschwung, Ellbogen, Hüfte, Drehung, Wippen in Stufen; Spur (0: wie gebaut) und Regung im Stand reisen in iBew.w über 256
const stufig = (x, a, d, n) => clamp(Math.round((x - a) / d), 0, n);
const gangzahl = (vor, arm, ell, huefte, dreh, wipp) => Math.round(clamp(vor + 1.5, 0, 5.1) * 200) + 1024 * (stufig(arm, 0.4, 0.15, 7) + 8 * stufig(ell, 0, 0.12, 3) + 32 * stufig(huefte, 0.4, 0.2, 7) + 256 * stufig(dreh, 0.4, 0.2, 7) + 2048 * stufig(wipp, 0.5, 0.25, 7));
const gangrest = (spur, ruhe) => 256 * ((spur < 0 ? 0 : 1 + stufig(spur, 0, 1 / 6, 6)) + 8 * stufig(ruhe, 0, 1 / 3, 3));

export class Figuren {
  // netz(geometrie, stoff, schatten, zahl) legt ein Instanz-Netz an, stoff = { mensch, licht, schatten }
  constructor(szene, stoffe) {
    this.szene = szene; this.stoffe = stoffe; this.tun = tun; this.netze = new Map(); this.offen = new Map(); this.nah = 0; this.m = new THREE.Matrix4(); this.mb = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.p = new THREE.Vector3(); this.s = new THREE.Vector3();
    this.feuer = []; this.stege = null; this.bauten = -1; this.zahlen = [0, 0, 0];
  }
  _netz(name, g, licht, zahl, schatten = !licht) { const o = new Instanzen(this.szene, name, g, licht ? this.stoffe.licht : this.stoffe.mensch, schatten, zahl, FELDER, this.stoffe.schatten); this.netze.set(name, o); return o; }
  // Feine Netze zu bauen kostet Zeit: je Bild ein paar Millisekunden, bis dahin gilt die nächst gröbere Fassung. Ferne Fassungen sind sofort da
  _tracht(t, d) {
    const name = t + d, o = this.netze.get(name); if (o) return o; if (d === 2) { const n = this._netz(name, tracht(t, 2), false, 128); this._wunsch(t + 1, 0, () => trachtschritte(t, 1), 48); this._wunsch(t + 0, 0, () => trachtschritte(t, 0), 24); return n; }
    this._wunsch(name, 1, () => trachtschritte(t, d), d === 'P' ? 8 : d ? 48 : 24); return this._tracht(t, d === 'P' ? 0 : d + 1);
  }
  _teil(name) { const o = this.netze.get(name); if (o) return o; this._wunsch(name, 1, () => ({ schritte: [], fertig: () => (GERAET[name] ? geraet(name) : (HAAR[name] || HUT[name])()) }), 32); return null; }
  // eilig: steht schon im Bild. Das Übrige wird auf Vorrat gebaut, wenn nichts Eiliges wartet
  _wunsch(name, eilig, plan, zahl) { const w = this.offen.get(name); if (w) { if (eilig) w.eilig = 1; return; } this.offen.set(name, { eilig, plan, zahl, g: null }); }
  *_plan(plan) { const p = plan(), teile = []; for (const s of p.schritte) { teile.push(yield* inSchritten(s)); yield; } return yield* inSchritten(() => p.fertig(teile)); }
  _baue() {
    if (!this.offen.size) return; let name = null, w = null; for (const [n, q] of this.offen) if (!w || q.g && !w.g && q.eilig >= w.eilig || q.eilig > w.eilig) { name = n; w = q; }
    const q = arbeite(w.g ||= this._plan(w.plan), w.eilig ? 6 : 2); if (!q.done) return; const G = GERAET[name]; this.offen.delete(name); this._netz(name, q.value, !!G?.licht, w.zahl, name.endsWith('0') || name.endsWith('1') || SCHATTEN.has(name));
  }
  // Eine Instanz schreiben: Matrix, Farbe, dann iBew, iPose, iGlied, iKleid (siehe HALTUNGSTEIL in gang.js)
  _setze(o, ma, r, g, b, M, hose, akz, haut, form) {
    const j = o.platz(), A = o.A, e = ma.elements; for (let i = 0; i < 16; i++) A[j + i] = e[i]; A[j + 16] = r; A[j + 17] = g; A[j + 18] = b; A[j + 19] = M.ph; A[j + 20] = M.g; A[j + 21] = M.gz; A[j + 22] = M.kopf; A[j + 23] = P[W.AL]; A[j + 24] = P[W.AR]; A[j + 25] = P[W.EL]; A[j + 26] = P[W.ER]; A[j + 27] = P[W.SL]; A[j + 28] = P[W.SR]; A[j + 29] = P[W.H]; A[j + 30] = P[W.K]; A[j + 31] = hose; A[j + 32] = akz; A[j + 33] = haut; A[j + 34] = form; return j;
  }

  anfang(sim, B) {
    this.B = B; this._baue(); for (const o of this.netze.values()) o.i = 0; schein.leer(); this.nah = this.gross = 0; this.zahlen[0] = this.zahlen[1] = this.zahlen[2] = 0;
    // Feuerstellen und Brücken ändern sich nur beim Bauen
    if (this.bauten !== sim.gebaeudeVersion || this.welt !== sim.welt) { this.bauten = sim.gebaeudeVersion; this.welt = sim.welt; this.feuer.length = 0; const wege = []; for (const v of sim.voelker) { for (const b of v.haeuser) if (b.typ === 'feuer' && b.bau >= 1) this.feuer.push(b); for (const s of v.wege || []) if (s.art === 'bruecke') wege.push(s); } this.stege = wege.length ? { welt: sim.welt, voelker: [{ wege }] } : null; }
  }
  // Höhe, auf der jemand steht: Gelände oder Brücke
  boden(x, z) { const h = max(this.welt.h(x, z), hangHoehe(x, z)); if (!this.stege || h > 2.4) return h; const b = brueckenHoehe(this.stege, x, z); return b === null || b < h ? h : b; }

  // B: was für alle gilt: { a, dt, uhr, takt, lupe, meer, welle, nacht, sicht(x, y, z, r), kx, ky, kz, px, gang, auswahl }
  // Rückgabe: true, wenn die Figur zu sehen ist (auch im Haus gilt st.ort für Kamera und Auswahl)
  zeige(sim, o, st, v, x, z) {
    let dt = this.B.dt; const B = this.B, t = B.uhr + o.id * 1.7, M = st.mensch ||= { p: new Float32Array(WERTE), aus: new Float32Array(WERTE), tu: { pose: POSE.steht, g: [], mit: 0 }, pose: null, hin: 0, nr: -1, sig: -1, kl: null, ox: 0, oz: 0, blick: NaN, stufe: 2, s: (o.id * 0.618) % 1, kopf: 0, ph: 0, g: 0, lid: 0, rec: null, netz: null, rest: 0, klein: 0, zx: 0, zz: 0, rx: 0, rz: 0, eil: 0, da: -1, bx: undefined, bz: 0, frisch: true, qx: 0, qz: 0, qn: -9 };
    // Außerhalb des Bildes genügt der Ort, und ganz fern jedes zweite oder dritte Bild: Die übrigen wiederholen das letzte
    // Zufälle (zufaelle.js): Wer mitfährt, gerettet wird oder hilft, hat einen Eintrag mit Ort und Haltung
    const ort = st.ort, wen = B.nr + o.id, bord = this.bord && this.bord.size ? this.bord.get(o.id) : undefined; if (bord) { if (bord.weg) { ort.x = bord.x; ort.y = bord.y; ort.z = bord.z; ort.innen = true; st.x = bord.x; st.z = bord.z; M.netz = null; return false; } if (bord.x !== undefined) { x = bord.x; z = bord.z; } if (M.ox || M.oz) M.ox = M.oz = 0; }
    if (M.kl && !bord && o.id !== B.auswahl) {
      if (!B.sicht(x, ort.y + 0.4, z, 4.2)) { if (wen % 12 === 0) { M.innen = imHaus(sim, o, v); ort.y = kruemmung(x, z) + this.boden(x, z); } M.ox = M.oz = 0; M.netz = null; st.x = ort.x = x; st.z = ort.z = z; st.r = o.r; st.g = 0; ort.innen = M.innen; return false; }
      if (M.netz && M.klein && wen % M.klein) { M.da = B.nr; const n = M.netz, j = n.platz(); n.A.set(M.rec, j); this.zahlen[2]++; M.rest += dt; return true; }
    } if (M.rest) { dt = Math.min(0.1, dt + M.rest); M.rest = 0; }
    // Was tut sie? Bei jeder Änderung sofort, sonst achtmal je Sekunde reihum
    const sig = (o.re ? o.re.ab * 2 + (sim.takt >= o.re.ab ? 1 : 0) : 0) + (o.posse ? 1e6 : 0) + (o.tempo > 0.05 ? 3e6 : 0) + (o.flieht ? 7e6 : 0) + (o.betet ? 1.3e7 : 0) + (o.ich ? o.ich[31] * 3e7 : 0) + (o.sagt ? o.sagt.bis * 11 : 0) + (o.tat + 1) * 5e9; let tu = M.tu;
    if (sig !== M.sig || wen % 8 === 0 || !M.kl) {
      M.sig = sig; this.tun(sim, o, v, tu, B.nacht); M.innen = imHaus(sim, o, v);
      { const ich = o.ich, f = ich ? ich[I.FROHSINN] : 50, r = ich ? ich[I.REIZBAR] : 50; M.miene = (o.angst || 0) > 0.45 || o.flieht ? 2 : r > 72 && f < 50 ? 3 : f < 24 ? 4 : f > 62 ? 1 : 0; }      // Miene: 0 ruhig, 1 zufrieden, 2 besorgt, 3 zornig, 4 traurig
      if (tu.pose !== M.pose) { if (M.pose) M.p.set(M.aus); M.pose = tu.pose; M.hin = 0; } if (!M.kl || wen % 64 === 0 && schluessel(o, v) !== M.kl.schluessel) M.kl = kleide(o, v, M.kl || {}); M.erwachsen = o.alter > 260;
      M.blick = NaN; if (tu.pose.rund && !tu.mit) { let bd = 22; for (const f of this.feuer) { const d = (f.x - x) ** 2 + (f.z - z) ** 2; if (d < bd && d > 0.15) { bd = d; M.blick = atan2(f.z - z, f.x - x); } } }
    }
    if (bord) { M.innen = false; if (bord.pose) { const n = bord.pose === 'sitzt' && bord.x !== undefined ? 'sitzt' : AUS_ZUFALL[bord.pose]; if (n) { tu.pose = POSE[n]; tu.g = tu.pose.g; tu.mit = 0; M.blick = NaN; M.sig = -1; } } }
    if (M.innen) { M.netz = null; M.ox = M.oz = 0; st.x = x; st.z = z; st.ort.x = x; st.ort.y = kruemmung(x, z) + this.welt.h(x, z); st.ort.z = z; st.ort.innen = true; return false; }
    const kl = M.kl, pose = tu.pose, alt = o.alter, jung = wuchs(alt), h0 = this.boden(x, z), meer = B.meer, k = 0.5 * kl.hoch * jung * (0.97 + o.gene[5] * 0.08) * B.lupe * (o.char ? 1.06 : 1); let r = bord && bord.r !== undefined ? bord.r : M.blick === M.blick ? M.blick : o.r, ph = -1; const deck = bord && bord.y !== undefined;
    // Miteinander: einander ansehen, umarmen, an der Hand gehen
    let zx = 0, zz = 0; const mit = tu.mit && B.gang.get(tu.mit); if (mit) {
      const dx = mit.x - (x + M.ox), dz = mit.z - (z + M.oz), d = hypot(dx, dz) || 1e-3; if (d < (M.eil ? 4.5 : 3)) {      // wer schon zusammengefunden hat, verliert sich im Gedränge nicht gleich wieder
        const n = pose.name; if (n === 'hand') { if (tu.mit < o.id) { const c = cos(mit.r), s = sin(mit.r), seite = (dx * -s + dz * c) > 0 ? -1 : 1, b = 0.54 * k; zx = mit.x - s * seite * b - x; zz = mit.z + c * seite * b - z; r = mit.r; ph = mit.ph; M.seite = -seite; } else { const c = cos(st.r), s = sin(st.r); M.seite = (dx * -s + dz * c) > 0 ? 1 : -1; } }
        else if (n === 'ruecken') r = atan2(-dz, -dx); else if (n === 'umarmt') { r = atan2(dz, dx); const f = (d - 0.34 * k) / d * 0.5; zx = M.ox + dx * f; zz = M.oz + dz * f; } else if (n === 'sitzt' || n === 'sitztLang') { if (!(M.blick === M.blick)) r = mit.r; } else r = atan2(dz, dx);
      }
    }
    if (pose.kreis) { const w = t * (pose.kreis > 1.2 ? 1.5 : 1.05) + M.s * 6, b = pose.kreis * 0.5 * jung; zx = cos(w) * b - b; zz = sin(w * 0.93) * b; } else if (pose.schritt) { const c = sin(t * 1.9) * pose.schritt * k * 2; zx = cos(st.r) * c; zz = sin(st.r) * c; } if (pose.dreht) r = o.r + t * pose.dreht; M.zx = zx; M.zz = zz; M.eil = zx || zz ? (pose.kreis ? 5 : 3) : 0; if (M.da < B.nr - 1) M.frisch = true; M.da = B.nr; x += M.ox; z += M.oz;      // den Versatz rechnet _raum, vor dem nächsten Bild
    // Wer mitfährt (Ballon, Deck, Boot), wird getragen und macht keine Schritte, auch wenn sein Ort sich bewegt
    if (bord && bord.x !== undefined && !bord.flucht) { st.x = x; st.z = z; }
    // Wer ruht und nur beiseite rückt, geht nicht: Der Körper gleitet mit, statt sich in die Schieberichtung zu drehen und halb aufzustehen
    { const ax = M.ox - M.qx, az = M.oz - M.qz; if (!bord && !M.eil && M.qn >= B.nr - 3 && abs(o.x - o.px) + abs(o.z - o.pz) < 0.01) { st.x += ax; st.z += az; } M.qn = B.nr; M.qx = M.ox; M.qz = M.oz; }
    gehe(st, x, z, r, 'mensch', null, k, clamp(Math.sqrt(0.5 / k) * M.kl.gang.takt, 0.6, 1.8), 0.95 * k, dt); if (ph >= 0 && st.g > 0.05) st.ph = ph;
    if (bord && bord.r !== undefined) st.r = r; const h = M.ox || M.oz ? this.boden(x, z) : h0, trocken_ = !deck && trocken(x, z), tief = deck || trocken_ ? -1 : meer - h, kr = kruemmung(x, z), steht = 1 - min(1, st.g * 4);
    // Waten bis zur Brust, dann schwimmen
    const schwimmt = tief > 1.12 * k; if (schwimmt && M.pose !== POSE.schwimmt) { M.p.set(M.aus); M.pose = POSE.schwimmt; M.hin = 0; } else if (!schwimmt && M.pose !== pose) { M.p.set(M.aus); M.pose = pose; M.hin = 0; } const Q = M.pose, w = Q.w, gl = 1 - Math.exp(-dt * (Q.w[W.N] || Q.w[W.S] || M.p[W.S] || M.p[W.N] ? 4.5 : 8)); M.hin = min(1, M.hin + dt * 3);
    for (let i = 0; i < WERTE; i++) M.p[i] += (w[i] - M.p[i]) * gl;
    if (o.betet && !o.schau && !(o.re && sim.takt >= o.re.ab) && !schwimmt) {
      // Andacht: gemeinsam die Arme heben, dann tief verneigen. Alle im selben Takt, der Chor singt dazu (siehe anbetung.js)
      const u = (B.uhr * 0.22) % 1, auf = smoothstep(u, 0.04, 0.22) * (1 - smoothstep(u, 0.42, 0.56)), ab = smoothstep(u, 0.5, 0.66) * (1 - smoothstep(u, 0.86, 1)), arm = auf + ab * 0.55; P.fill(0); P[W.AL] = P[W.AR] = 0.35 + 2.4 * arm; P[W.EL] = P[W.ER] = 1.3 * (1 - arm) + 0.3 * arm; P[W.SL] = P[W.SR] = -0.3 * (1 - arm) + 0.16 * auf; P[W.K] = 1.62; P[W.B] = ab * 1.35 - auf * 0.14; P[W.KN] = ab * 0.2 - auf * 0.3; M.p.set(P);
    } else { P.set(M.p); if (Q.b) { D.fill(0); Q.b(D, t, M.s); for (let i = 0; i < WERTE; i++) P[i] += D[i] * M.hin; } if (o.kommt && v && v.andacht > 0 && v.gabe && o.andachtNr === v.andachtNr && o.id % 2 === 0) { P[W.AL] = P[W.AR] = 0.95; P[W.EL] = P[W.ER] = 0.75; P[W.SL] = P[W.SR] = -0.08; } }
    if (Q.innen && M.seite) { P[M.seite > 0 ? W.SR : W.SL] += 0.2; P[M.seite > 0 ? W.AR : W.AL] += 0.02; }
    if (!schwimmt && steht < 1) { P[W.H] *= steht; P[W.K] *= steht; if (P[W.Y]) P[W.Y] *= steht; if (!Q.fest) { const f = Q.kreis || Q === POSE.flieht || Q === POSE.licht || Q.innen ? 1 : steht; if (f < 1) for (let i = 0; i < 6; i++) P[i] *= f; P[W.B] *= 0.3 + 0.7 * steht; } }
    if (M.zieht && steht < 1 && !schwimmt) { const f = 1 - steht; P[W.AL] = P[W.AR] = -0.5 * f; P[W.EL] = P[W.ER] = 0.12; P[W.SL] = P[W.SR] = 0.08; P[W.B] += 0.13 * f; }      // die Arme hinten an der Deichsel (stadt.js)
    P[W.B] += kl.krumm * (1 - min(1, abs(P[W.N]) + abs(P[W.S]))); M.aus.set(P);
    // Sichtbar? Dann Größe im Bild und Detailstufe
    ort.innen = false; M.netz = null; const lie = min(1, (abs(P[W.N]) + abs(P[W.S])) / 1.4), knie = P[W.H] > 0.02 || P[W.K] > 0.02 ? 0.95 - hueftHoehe(P[W.H], P[W.K]) : 0; let y = (deck ? bord.y : kr + (schwimmt ? meer - 0.2 * k : trocken_ ? h : max(h, meer - 1.1 * k)) - (v && verschuettet(sim, o) ? 0.62 * k : 0)) + (P[W.Y] - knie * (1 - lie) + lie * (schwimmt ? 0 : P[W.N] ? 0.115 : 0.15)) * k; if (tief > 0 && B.welle.w > 0) { const d = x * B.welle.x + z * B.welle.y - B.welle.z; y += B.welle.w * (d > 0 ? Math.exp(-d * d * 0.16) : Math.exp(d * 0.055)); }
    ort.x = x; ort.y = y; ort.z = z; const d2 = (x - B.kx) ** 2 + (y - B.ky) ** 2 + (z - B.kz) ** 2; if (!B.sicht(x, y + 0.5 * k, z, 1.1 * k + 2.6)) return true;
    const gross = 1.75 * k * B.px / Math.sqrt(d2 + 0.01); let d = stufe(gross, M.stufe, GRENZE); if (d === 0 && this.nah >= GRENZE.zahl) d = 1; if (d === 0) this.nah++; M.stufe = d; this.zahlen[d]++; if (gross < 1.2) return true; M.klein = gross < 9 ? 3 : gross < 20 ? 2 : 0;
    // Eigener Gang und Stimmung (aussehen.js: gang): Frohe federn, Traurige lassen Kopf und Arme hängen, wer eilt oder sich fürchtet, beugt sich vor und hält den Blick nach vorn. Wer mitfährt oder schwimmt, bleibt, wie er ist
    const E = kl.gang, geh = 1 - steht, froh = o.ich ? clamp((o.ich[I.FROHSINN] - 50) / 32, -1, 1) : 0, eilt = max(smoothstep(st.g, 0.5, 0.9), o.flieht ? 1 : 0, clamp(((o.angst || 0) - 0.3) * 1.5, 0, 0.7)), trueb = max(0, -froh) * (1 - eilt), heiter = max(0, froh), still = bord || schwimmt;
    if (!still) { const ab = 1 - lie; P[W.B] += ab * (E.vor * (0.4 + 0.6 * geh) + geh * (0.1 * eilt + 0.06 * trueb)); P[W.KN] += ab * (E.kopf + 0.16 * trueb - 0.07 * heiter - geh * 0.1 * eilt); }
    M.gz = still ? gangzahl(P[W.B], 1, 0, 1, 1, 1) : gangzahl(P[W.B], E.arm * (1 + 0.2 * heiter - 0.25 * trueb) * (1 + 0.25 * eilt), E.ell + 0.1 * eilt, E.huefte * (1 - 0.25 * eilt) * (1 + 0.15 * heiter), E.dreh * (1 + 0.2 * eilt), E.wipp * (1 + 0.4 * heiter - 0.3 * trueb) * (1 - 0.3 * eilt));
    const gw = still ? 0 : gangrest(E.spur, lie < 0.05 && P[W.H] < 0.05 && P[W.K] < 0.05 && !Q.kreis && !Q.dreht && !Q.schritt ? E.ruhe : 0);
    const spricht = Q.mund ? (o.sagt && o.sagt.bis > sim.takt || Q !== POSE.redet ? Q.mund : 0) : 0; M.lid += ((Q.zu ? 1 : 0) - M.lid) * gl; P[W.KN] = clamp(P[W.KN], -0.8, 0.9); P[W.KD] = clamp(P[W.KD], -1.3, 1.3); M.kopf = floor(150 + P[W.KN] * 100) + gw + clamp(P[W.KD] / 4 + 0.5, 0.02, 0.98); M.ph = st.ph; M.g = st.g;
    const form = formzahl(kl.bauch, (kl.kopf || 0) * 0.4 + kindskopf(alt) * 0.95, kl.schulter, M.lid, spricht ? (0.5 + 0.5 * sin(t * 11 + sin(t * 5))) * (spricht > 1 ? 1 : 0.8) : 0, kl.muster), c = st.r, lang = 0.86 * k, vx = cos(c), vz = sin(c), lx = sin(P[W.S]) * lang, lv = -sin(P[W.N]) * lang;
    // Farben, krank und gesegnet färben alles
    let r0 = kl.oben[0], g0 = kl.oben[1], b0 = kl.oben[2], hose = kl.hose, akz = d === 2 ? kl.haarp : kl.akz, haut = kl.haut; if (o.krank) { r0 += (KRANK[0] - r0) * 0.12; g0 += (KRANK[1] - g0) * 0.12; b0 += (KRANK[2] - b0) * 0.12; haut = kl.fahl; } if (o.segen > 0) { r0 += (HELL[0] - r0) * 0.22; g0 += (HELL[1] - g0) * 0.22; b0 += (HELL[2] - b0) * 0.22; }
    // Gelegt wird um die Körpermitte: Wer liegt, nimmt Platz nach beiden Seiten. Modell +x zeigt nach (sin r, -cos r)
    this.m.compose(this.p.set(x + vx * lv + vz * lx, y, z + vz * lv - vx * lx), this._liegt(x, z, x + vx * lv + vz * lx, z + vz * lv - vx * lx, lie > 0.3 && !deck && !schwimmt ? (lie - 0.3) / 0.7 : 0, P[W.N], PI / 2 - c, P[W.S]), this.s.set(k * kl.breit, k, k * kl.tief));
    // Gesicht, Miene und Anlagen reisen in den Farbwerten über 4 mit (wesen.js, kopf.js), auch bei Haar, Bart und Hut: So sitzen sie auf jedem Gesicht
    const z0 = this.z0 = 4 * ((kl.gesicht || 0) + 8 * (M.miene || 0)), z1 = this.z1 = 4 * (kl.zug1 || 0), z2 = this.z2 = 4 * (kl.zug2 || 0), netz = this._tracht(kl.tracht, d === 0 && gross > GRENZE.gross && this.gross++ < GRENZE.portraets ? 'P' : d), j = this._setze(netz, this.m, r0 + z0, g0 + z1, b0 + z2, M, hose, akz, haut, form); if (d === 2) { if (M.klein) { const R = M.rec ||= new Float32Array(BREIT), A = netz.A; for (let i = 0; i < BREIT; i++) R[i] = A[j + i]; M.netz = netz; } return true; }
    if (kl.haar) this._stueck(kl.haar, kl.haarf, M, hose, kl.akz, haut, form, HAARMUSTER); if (kl.bart) this._stueck(kl.bart, kl.haarf, M, hose, kl.akz, haut, form, HAARMUSTER); if (kl.hut && !(lie > 0.5)) this._stueck(kl.hut, kl.hutf, M, hose, kl.akz, haut, form); if (kl.umhang) this._stueck('umhang', kl.hutf, M, hose, kl.akz, haut, form);
    if (Q !== pose || lie > 0.5 && !Q.g.length) return true; const g = tu.g; for (let i = 0; i < g.length; i++) {
      const n = g[i], G = GERAET[n], boden = G.wo === 'boden'; if (boden && steht < 0.6 && n !== 'ball') continue; const o2 = this._teil(n); if (!o2) continue; if (!boden) { this._setze(o2, this.m, 1, 1, 1, M, hose, kl.akz, haut, form); if (G.licht && n !== 'bildfeld') this.leuchte(x + vx * 0.3 * k, z + vz * 0.3 * k, n === 'schirm' ? 1.5 : 3.1, n === 'flamme' ? 0.85 + 0.15 * sin(t * 9) * sin(t * 13.7) : 1, n); continue; }
      let bx = x, bz = z, by = h, rot = PI / 2 - c, roll = 0; if (n === 'ball') { const vor = (0.75 + 0.3 * sin(t * 2.1)) * k; bx += vx * vor; bz += vz * vor; by = this.boden(bx, bz); roll = st.lang * 3; } else if (n === 'klotz' || n === 'werkstueck') by = this.boden(x + vx * (n === 'klotz' ? 0 : 0.5 * k), z + vz * (n === 'klotz' ? 0 : 0.5 * k));
      if (n === 'ball') { this.mb.compose(this.p.set(bx, kruemmung(bx, bz) + by + 0.11 * k, bz), this.q.setFromEuler(this.e.set(roll, rot, 0)), this.s.setScalar(k)); const E = this.mb.elements; E[12] -= E[4] * 0.11; E[13] -= E[5] * 0.11; E[14] -= E[6] * 0.11; } else this.mb.compose(this.p.set(bx, kruemmung(bx, bz) + by, bz), this.q.setFromEuler(this.e.set(0, rot, 0)), this.s.setScalar(k)); this._setze(o2, this.mb, 1, 1, 1, M, hose, kl.akz, haut, form);
    }
    return true;
  }
  // Wer liegt, liegt auf dem Boden: Drehung nach der Geländeneigung, der Ansatz rückt auf die Höhe am Hang. Schreibt in this.q und this.p
  _liegt(x, z, fx, fz, wie, rx, ry, rz) {
    this.q.setFromEuler(this.e.set(rx, ry, rz)); if (wie <= 0) return this.q; const w = this.welt, e = 0.35, n = this.n ||= new THREE.Vector3(), q = this.q2 ||= new THREE.Quaternion(); n.set(w.h(x - e, z) - w.h(x + e, z), 2 * e, w.h(x, z - e) - w.h(x, z + e)).normalize(); this.p.y += (w.h(fx, fz) - w.h(x, z)) * wie; return this.q.premultiply(q.setFromUnitVectors(OBEN, n).slerp(GERADE, 1 - wie));
  }
  // Platz für jeden (raum.js): alle, die eben im Bild waren, dazu die Tiere, die Wagen und wen ein Zufall führt
  _raum(sim, stadt = null) {
    const R = this.raum ||= new Raum(), B = this.B; if (B.dt > 0 && B.lupe >= 2.4 && B.nr % 2) { this.warte = B.dt; return; } const dt = B.dt > 0 ? B.dt + (this.warte || 0) : 0; this.warte = 0; R.leer(); const gang = B.gang, vor = B.nr - 1; let einer = false;      // ganz aus der Ferne genügt jedes zweite Bild, näher würde es ruckeln
    for (const o of sim.wesen) {
      const st = gang.get(o.id); if (!st) continue; const M = st.mensch; if (M && M.da === vor && M.kl && !st.ort.innen) {
        if (this.bord && this.bord.has(o.id)) { R.fest(o.id, st.ort.x, st.ort.z, 0, 0, 0.13 * B.lupe); M.bx = undefined; continue; }
        const x = o.px + (o.x - o.px) * B.a, z = o.pz + (o.z - o.pz) * B.a, p = M.pose, still = o.tempo <= 0.05, fest = p && (p.w[W.N] || p.w[W.S] || p.w[W.H] || p.w[W.K]) || o.betet; einer = true;
        R.mensch(M, o.id, x, z, 0.5 * M.kl.hoch * wuchs(o.alter) * B.lupe, M.zieht ? 0.35 : !still ? 1 : fest ? 0.15 : 0.3, p === POSE.umarmt || p === POSE.hand ? M.tu.mit : 0, dt, M.frisch); M.frisch = false;
      } else { if (M) M.bx = undefined; if (!(st.leib > 0)) continue; if (!B.sicht(st.ort.x, st.ort.y, st.ort.z, st.halb + 4)) st.qx = undefined; else { const q = st.ort, vx = st.qx === undefined ? 0 : (q.x - st.qx) / dt, vz = st.qx === undefined ? 0 : (q.z - st.qz) / dt, h = st.halb; st.qx = q.x; st.qz = q.z; R.fest(o.id, q.x, q.z, hypot(vx, vz) < 9 ? vx : 0, hypot(vx, vz) < 9 ? vz : 0, st.leib, cos(st.r) * h, sin(st.r) * h); } }
    }
    if (einer && stadt) for (const g of stadt.wagen) {      // die Leute gehen dem Wagen aus dem Weg; wer ihn zieht, bleibt an der Deichsel
      if (g.r === null || g.x === undefined) continue; const f = stadt.lose.form(g.f.name), r = f.quer; if (!(r > 0) || !B.sicht(g.x, sim.welt.h(g.x, g.z), g.z, 5)) { g.qx = undefined; continue; } const s = sin(g.r), c = cos(g.r), m = (f.vorn + f.hinten) / 2, h = max(0.01, (f.vorn - f.hinten) / 2 - r), vx = g.qx === undefined ? 0 : (g.x - g.qx) / dt, vz = g.qx === undefined ? 0 : (g.z - g.qz) / dt, geht = hypot(vx, vz) < 9; g.qx = g.x; g.qz = g.z;
      const wagen = R.fest(-1 - (g.id || 0), g.x + s * m, g.z + c * m, geht ? vx : 0, geht ? vz : 0, r, s * h, c * h); if (g.wer) wagen.id = wagen.mit = g.id;
    }
    if (einer) R.loese(dt, kartenstand(sim), this.stege ? this.halt ||= (x, z, ox, oz) => brueckenHoehe(this.stege, x, z) === null || brueckenHoehe(this.stege, x + ox, z + oz) !== null : null);
  }
  _stueck(name, f, M, hose, akz, haut, form, muster = 0) { const o = this._teil(name); if (o) this._setze(o, this.m, f[0] + this.z0, f[1] + this.z1, f[2] + this.z2, M, hose, akz, haut, form % 262144 + muster); }      // Muster nur auf dem Kleid, Haare haben ihr eigenes
  // Der Schein einer Flamme oder eines Bildschirms. Wohin er fällt, entscheidet jede Oberfläche selbst (schein.js)
  leuchte(x, z, r, stark, art) { const n = this.B.nacht; if (n > 0.1) schein.licht(x, kruemmung(x, z) + max(this.boden(x, z), this.B.meer) + (art === 'feuer' ? 0.7 : 0.75), z, r, n * stark * (art === 'feuer' ? 3.5 : 2.5), art === 'schirm' ? 'schirm' : 'flamme'); }
  ende() {
    // Auch die Feuerstellen werfen Licht auf den Platz
    for (const f of this.feuer) if ((f.x - this.B.kx) ** 2 + (f.z - this.B.kz) ** 2 < 14400) this.leuchte(f.x, f.z, 6.8, 1.15 + 0.12 * sin(this.B.uhr * 8 + f.id) * sin(this.B.uhr * 5.3), 'feuer');
    for (const o of this.netze.values()) o.fertig();
  }
}
const OBEN = new THREE.Vector3(0, 1, 0), GERADE = new THREE.Quaternion(), HAARMUSTER = 6 * 262144, FELDER = [['iBew', 4], ['iPose', 4], ['iGlied', 4], ['iKleid', 4]], BREIT = 35, SCHATTEN = new Set(['strohhut', 'zylinder', 'filzhut', 'umhang', 'wolke', 'hacke', 'speer', 'kiste', 'sack', 'klotz', 'werkstueck', 'staffelei', 'stock', 'topf']);

