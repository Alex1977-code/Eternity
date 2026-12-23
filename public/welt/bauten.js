// Gebäude von der Feuerstelle bis zur Kuppelstadt, dazu Windräder, Mühlen und (über stadt.js) Wege, Mauern und Verkehr.
// Die Formen selbst stehen in haeuser.js und stadtbauten.js, hier werden sie auf die Insel gestellt.
import * as THREE from 'three';
import { U, kruemmung } from './gemeinsam.js';
import { teil, kasten, kugel, fuege, buntMaterial, M } from './formen.js';
import { W, reihe, busch } from './beiwerk.js';
import { HAEUSER, LAGE, klasse, hausform } from './haeuser.js';
import { FORMEN, GABE, GERUEST, gruppe } from './stadtbauten.js';
import { Stapel } from './stapel.js';
import { Stadt, netz } from './stadt.js';
import { GUETE } from './guete.js';
import { mitSchein } from './schein.js';
import { massstab } from '../sim/umriss.js';
import * as unterbau from './unterbau.js';

export const TYPEN = ['haus', ...Object.keys(FORMEN)];
const stufeVon = (b) => Math.max(0, Math.min(7, b.stufe | 0)), formVon = (b) => Math.abs(b.form ?? b.id % 8) | 0, hochVon = (b) => b.hoch ?? 0.5;
// Welche Form ein Gebäude bekommt. Alte Stände ohne form und hoch erhalten Ersatzwerte aus ihrer Nummer
export function schluessel(b) {
  const st = stufeVon(b), typ = FORMEN[b.typ] ? b.typ : 'haus'; if (typ === 'haus') return `haus${st}.${hausform(st, formVon(b), hochVon(b))}.${klasse(hochVon(b))}`;
  const g = gruppe(typ, st); return `${typ}${g}.${formVon(b) % FORMEN[typ][g].length}${(typ === 'denkmal' || typ === 'kraftwerk') && st > 5 ? '.' + st : ''}`;
}
export function bauform(b) { const st = stufeVon(b), typ = FORMEN[b.typ] ? b.typ : 'haus'; if (typ === 'haus') return HAEUSER[st][hausform(st, formVon(b), hochVon(b))](klasse(hochVon(b))); const l = FORMEN[typ][gruppe(typ, st)]; return l[formVon(b) % l.length](st); }
export { LAGE };

const OBEN = new THREE.Vector3(0, 1, 0), NORM = new THREE.Vector3(), QN = new THREE.Quaternion();
const blatt = () => { const g = new THREE.BoxGeometry(0.16, 1.8, 0.03, 2, 8, 1).translate(0.03, 0.9, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 1.8, w = 0.6 * (1 - t), x = p.getX(i) * (1 - 0.72 * t); p.setXYZ(i, x * Math.cos(w), p.getY(i), p.getZ(i) + x * Math.sin(w)); } g.computeVertexNormals(); return teil(g, '#f2f5f5', { m: M.putz, fest: true }); };
const drehZ = (a, ...t) => t.flat(Infinity).map((g) => g.applyMatrix4(new THREE.Matrix4().makeRotationZ(a)));
// Was sich dreht. Achse ist immer z
const RAEDER = {
  windrad: () => [reihe(3, (i, a) => drehZ(a, blatt())), kugel(0.1, '#dfe5e6', {}, 2)],
  segel: () => [reihe(4, (i, a) => drehZ(a + 0.4, kasten(0.05, 1.75, 0.05, '#5a4029', { m: M.holz, fest: true }), kasten(0.34, 1.35, 0.012, '#e9dfc8', { x: 0.19, y: 0.35, z: 0.02, ry: 0.22, m: M.stoff, fest: true }), reihe(6, (k) => kasten(0.38, 0.018, 0.02, '#5a4029', { x: 0.18, y: 0.38 + k * 0.26, z: 0.03, m: M.holz })))), kugel(0.11, '#4b3323', { s: [1, 1, 1.8], m: M.holz }, 1)],
  wasserrad: () => [reihe(2, (i) => teil(new THREE.TorusGeometry(0.62, 0.03, 6, 26), '#6d5238', { z: i * 0.34 - 0.17, m: M.holz, fest: true })), reihe(12, (i, a) => drehZ(a, kasten(0.03, 0.24, 0.36, '#7a5c3c', { y: 0.46, m: M.holz, fest: true }))), reihe(6, (i, a) => drehZ(a, kasten(0.035, 0.6, 0.035, '#5a4029', { z: 0.17, m: M.holz }), kasten(0.035, 0.6, 0.035, '#5a4029', { z: -0.17, m: M.holz }))), kugel(0.09, '#4b3323', { s: [1, 1, 2.4], m: M.holz }, 1)],
};
// Überwucherte Ruinen: Büsche über eingefallenen Mauern
const WILDWUCHS = () => [reihe(9, (i) => busch(0.2 + (i % 3) * 0.08, i, { x: Math.cos(i * 2.4) * (0.3 + i * 0.09), z: Math.sin(i * 2.4) * (0.3 + i * 0.09), y: 0.12 + (i % 3) * 0.12 })), reihe(6, (i) => kasten(0.2, 0.14, 0.16, '#8d867b', { x: Math.cos(i * 1.9) * 1.0, z: Math.sin(i * 1.9) * 1.0, ry: i, m: M.stein }))];

// Die Tür liegt auf Höhe der Straße, bergab füllt der Unterbau die Lücke (unterbau.js). Zelte und Hütten rücken näher an den Boden
export function hausHoehe(sim, b) {
  const w = sim.welt, mitte = w.h(b.x, b.z); if (b.typ === 'hafen') return Math.max(0, (sim.erwaermung || 0) * 1.7); if (b.typ === 'feld' || b.typ === 'vieh' || b.typ === 'park' || b.typ === 'feuer') return mitte;
  return Math.min(mitte + (stufeVon(b) ? 0.3 : 0.1), Math.max(mitte, w.h(b.x + Math.sin(b.rot), b.z + Math.cos(b.rot)))) - 0.03;
}

export class Bauten {
  constructor(szene) {
    const viel = GUETE.gras >= 1 ? 1 : GUETE.gras > 0.3 ? 0.6 : 0.4;
    this.szene = szene; this.mat = mitSchein(buntMaterial({ side: THREE.DoubleSide })); this.rauch = []; this.raeder = []; this.rampen = []; this.plaetze = new Map(); this.lauf = 0; this.zeit = null; this.uhr = 0;
    this.fest = new Stapel(szene, this.mat, 900, Math.round(520000 * viel), 3000000 * viel); this.lose = new Stapel(szene, this.mat, 128, 60000); this.stadt = new Stadt(this.fest, this.lose);
    this.drehen = []; this.gaben = Object.fromEntries(Object.entries(GABE).map(([k, f]) => [k, this._netz(fuege(f()), 160)]));
    this.m = new THREE.Matrix4(); this.c = new THREE.Color(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(); this.e = new THREE.Euler(0, 0, 0, 'YXZ');
  }
  _netz(g, max) {
    const n = new THREE.InstancedMesh(g, this.mat, max);
    n.setColorAt(0, new THREE.Color()); n.count = 0; n.castShadow = n.receiveShadow = true; n.frustumCulled = false;
    this.szene.add(n); return n;
  }

  // Dasselbe für Gebäude (siehe proben in wesen.js): ein Platzhalter mit allem, was die Shaderfassung eines Stapels bestimmt
  proben() { const g = fuege(kugel(0.1, '#ffffff', {}, 0)), b = new THREE.BatchedMesh(1, g.attributes.position.count, g.index.count, this.mat); b.addGeometry(g); b.setColorAt(b.addInstance(0), new THREE.Color()); b.castShadow = b.receiveShadow = true; b.customDepthMaterial = this.fest.customDepthMaterial; return [b]; }

  // Läuft zweimal je Sekunde und nach jedem Umbau. Angefasst wird nur, was sich verändert hat
  aktualisiere(sim) {
    netz.pruefe(sim); const w = sim.welt, lauf = ++this.lauf, erd = (w.version || 0) + (sim.erwaermung > 0 ? Math.round(sim.erwaermung * 60) / 1000 : 0); let wandel = false;
    for (const v of sim.voelker) for (const b of v.haeuser) {
      let o = this.plaetze.get(b); const bau = Math.round(b.bau * 50);
      if (o && o.x === b.x && o.z === b.z && o.rot === b.rot && o.bau === bau && o.stufe === b.stufe && o.form === b.form && o.hoch === b.hoch && o.erd === erd && o.farbe === v.farbe && o.vst === v.stufe && o.ruine === b.ruine) { o.lauf = lauf; continue; }
      if (!o) this.plaetze.set(b, o = { b, v }); Object.assign(o, { lauf, v, x: b.x, z: b.z, rot: b.rot, bau, stufe: b.stufe, form: b.form, hoch: b.hoch, erd, farbe: v.farbe, vst: v.stufe, ruine: b.ruine }); this._stelle(sim, o, b, v); wandel = true;
    }
    for (const [b, o] of this.plaetze) if (o.lauf !== lauf) { this._raeume(o); this.plaetze.delete(b); wandel = true; }
    if (wandel) { unterbau.merke([...this.plaetze].map(([b, o]) => [b, o.tief, o.fuss, o.gr])); this._bewegtes(sim); this._dachkarte(); } this.stadt.aktualisiere(sim); this._lichter(sim);
  }
  // Wie hoch die Dächer reichen, je 2-Meter-Zelle: Vögel und Flugzeuge bleiben darüber
  _dachkarte() { const K = this.daecher ||= new Float32Array(100 * 100); K.fill(-99); for (const [b, o] of this.plaetze) { if (b.typ === 'feld' || !(o.hoehe > 0.5)) continue; const r = Math.ceil(((o.st?.f.breit || 1) * o.gr + 0.6) / 2), i0 = Math.floor((o.x + 100) / 2), j0 = Math.floor((o.z + 100) / 2), y = o.y + o.hoehe - kruemmung(o.x, o.z); for (let j = Math.max(0, j0 - r); j <= Math.min(99, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(99, i0 + r); i++) if (K[j * 100 + i] < y) K[j * 100 + i] = y; } }
  dach(x, z) { const i = Math.floor((x + 100) / 2), j = Math.floor((z + 100) / 2); return !this.daecher || i < 0 || j < 0 || i > 99 || j > 99 ? -99 : this.daecher[j * 100 + i]; }
  // Fenster leuchten, solange die Bewohner wach sind, am hellsten, wenn sie daheim sind. Schlafen alle oder wohnt dort niemand, bleibt es dunkel. Ohne Angaben (alter Stand) gilt die alte Streuung
  _lichter(sim) {
    const L = this.licht ||= new Map(); L.clear(); let bekannt = false; for (const w of sim.wesen) if (w.volk >= 0 && w.haus && !w.tot) { bekannt = true; let h = L.get(w.haus); if (!h) L.set(w.haus, h = { n: 0, wach: 0 }); h.n++; if (!(w.ich && w.ich[31] === 1)) h.wach += w.drin === w.haus ? 1 : 0.55; }
    for (const [b, o] of this.plaetze) if (b.typ === 'haus' && b.bau >= 1 && !b.ruine && o.st) { const h = L.get(b.id), q = !bekannt ? -1 : !h || !h.wach ? 0 : Math.min(4, 1 + Math.ceil(h.wach / h.n * 3)); if (q === o.licht) continue; o.licht = q; this.c.setHSL(o.v.farbe, 0.6, 0.5); this.fest.faerbe(o.st, this.c, q < 0 ? 1 : 1.02 + q * 0.1); }
  }
  _raeume(o) { for (const k of ['st', 'ger', 'gruen', 'unter']) if (o[k]) { this.fest.weg(o[k]); o[k] = null; } }
  _stelle(sim, o, b, v) {
    const w = sim.welt, art = { ...b }, f = this.fest.form(schluessel(b), () => bauform(art)), st = stufeVon(b);
    const h = hausHoehe(sim, b), y = h - (b.typ === 'feld' ? 0.05 : 0) + kruemmung(b.x, b.z), gr = massstab(b), hy = b.typ === 'haus' ? 0.94 + ((b.id * 37) % 11) / 11 * (st > 4 ? 0.3 : 0.14) : 1, fertig = b.bau >= 1, ruine = !!b.ruine, flach = b.typ === 'feld' || b.typ === 'vieh' || b.typ === 'park' || b.typ === 'feuer';
    this.q.setFromEuler(this.e.set(ruine ? 0.05 : 0, b.rot, ruine ? 0.04 : 0));
    // Äcker, Weiden, Parks und Feuerstellen schmiegen sich an den Hang
    if (b.typ === 'feld' || b.typ === 'vieh' || b.typ === 'park' || b.typ === 'feuer') this.q.premultiply(QN.setFromUnitVectors(OBEN, NORM.set(w.h(b.x - 1.3, b.z) - w.h(b.x + 1.3, b.z), 2.6, w.h(b.x, b.z - 1.3) - w.h(b.x, b.z + 1.3)).normalize()));
    this.m.compose(this.p.set(b.x, y - (ruine ? 0.15 : 0), b.z), this.q, this.s.set(gr, gr * hy * (ruine ? 0.85 : flach ? Math.max(0.12, b.bau) : 1), gr));
    this.c.setHSL(v.farbe, 0.6, 0.5); if (!o.st) o.st = this.fest.stelle(f, this.m, this.c); else { this.fest.wechsle(o.st, f); this.fest.setze(o.st, this.m); }
    // Am Hang füllt ein Unterbau die Lücke bis zum Boden
    const tief = unterbau.tiefe(w, b, h, gr); o.tief = tief; o.fuss = h; if (tief < 0) { if (o.unter) { this.fest.weg(o.unter); o.unter = null; } } else { const g = this.fest.form(unterbau.name(b, tief), () => unterbau.form(art, tief), true); this.m.compose(this.p.set(b.x, y, b.z), this.q.setFromEuler(this.e.set(0, b.rot, 0)), this.s.set(gr, gr, gr)); if (o.unter) { this.fest.wechsle(o.unter, g); this.fest.setze(o.unter, this.m); } else o.unter = this.fest.stelle(g, this.m, this.c); }
    // Was noch gebaut wird, wächst Stein auf Stein, Verlassenes zerfällt von oben
    o.licht = undefined; this.fest.faerbe(o.st, this.c, ruine ? 2.75 : fertig || flach ? 1 : -Math.max(0.15, f.hoch * b.bau));
    o.y = y; o.gr = gr; o.hoehe = f.hoch * gr * hy;
    const soll = (name, bau2, an, s) => { if (an) { this.m.compose(this.p.set(b.x, y, b.z), this.q.setFromEuler(this.e.set(0, b.rot, 0)), s); if (o[name]) this.fest.setze(o[name], this.m); else o[name] = this.fest.stelle(this.fest.form(name, bau2), this.m, this.c, 130); } else if (o[name]) { this.fest.weg(o[name]); o[name] = null; } };
    soll('ger', GERUEST, !fertig && !ruine && !flach, this.s.set(gr * 0.98, Math.max(0.6, Math.min(f.hoch, f.hoch * b.bau + 0.7) * gr * hy), gr * 0.98)); soll('gruen', WILDWUCHS, ruine, this.s.set(1, 1, 1));
  }
  // Rauch, Räder und Startrampen: abgeleitete Listen für effekte.js und bild()
  _bewegtes(sim) {
    this.rauch = []; this.raeder = []; this.rampen = []; let kamine = 0; const dort = (o, x, y, z, mehr) => { const a = o.gr, s = Math.sin(o.rot), c = Math.cos(o.rot); return { x: o.x + (x * c + z * s) * a, y: o.y + y * a, z: o.z + (z * c - x * s) * a, ...mehr }; };
    for (const [b, o] of this.plaetze) {
      if (b.bau < 1 || b.ruine) continue; const st = stufeVon(b), g = gruppe(b.typ, st), f = FORMEN[b.typ] ? formVon(b) % FORMEN[b.typ][g].length : 0, vs = o.v.stufe || 0;
      if (b.typ === 'fabrik' && g === 0 && vs < 6) this.rauch.push(dort(o, f ? 1.05 : 1.1, f ? 4.7 : 3.9, f ? 1.0 : -0.75));
      else if (b.typ === 'kraftwerk' && g < 2) this.rauch.push(g ? dort(o, -0.75, 2.5, -0.35) : dort(o, 0.95, 4.5, -0.6));
      else if (b.typ === 'feuer') this.rauch.push(dort(o, 0, 0.8, 0, { klein: true }));
      else if (b.typ === 'werkstatt' && g === 2 && f === 0) this.rauch.push(dort(o, 0.15, 2.4, -0.55, { klein: true }));
      else if (b.typ === 'haus' && st > 0 && st < 5 && b.id % 9 === 0 && kamine++ < 9) this.rauch.push(dort(o, 0.1, o.hoehe / o.gr + 0.05, -0.2, { klein: true }));
      if (b.typ === 'windrad') this.raeder.push(dort(o, 0, 4.6, 0.36, { art: 'windrad', rot: b.rot, tempo: 1.8, gr: o.gr }));
      if (b.typ === 'muehle' && g === 1) this.raeder.push(dort(o, 1.02, 0.55, 0, { art: 'wasserrad', rot: b.rot + Math.PI / 2, tempo: -0.7, gr: o.gr }));
      if (b.typ === 'muehle' && g === 2) this.raeder.push(f ? dort(o, 0, 2.62, 0.72, { art: 'segel', rot: b.rot, tempo: 0.7, gr: o.gr }) : dort(o, 0, 2.3, 0.76, { art: 'segel', rot: b.rot, tempo: 0.8, gr: o.gr }));
      if (b.typ === 'startrampe') this.rampen.push({ x: b.x, y: o.y + 0.6, z: b.z });
    }
    if (this.raeder.length > 40) this.raeder.length = 40;
    while (this.drehen.length > this.raeder.length) this.lose.weg(this.drehen.pop()); this.raeder.forEach((r, i) => { const f = this.lose.form(r.art, RAEDER[r.art]); if (!this.drehen[i]) this.drehen[i] = this.lose.stelle(f, this.m.makeTranslation(r.x, r.y, r.z), this.c); else this.lose.wechsle(this.drehen[i], f); });
  }

  // Gaben liegen rund um den Altar, unterwegs werden sie getragen
  opfer(sim, orte, gang) {
    this.stadt.leute = gang;      // wer einen Handkarren ziehen kann
    const m = this.m, q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), ach = new THREE.Vector3(0, 1, 0); for (const k in this.gaben) this.gaben[k].count = 0;
    const lege = (form, x, y, z, w, g) => { const n = this.gaben[form]; if (n.count >= 160) return; n.setMatrixAt(n.count++, m.compose(p.set(x, y, z), q.setFromAxisAngle(ach, w), s.setScalar(g))); };
    for (const v of sim.voelker) {
      if (!v.gabe || !v.altar) continue; const f = v.gabe.form, da = v.andacht > 0 ? Math.min(v.gabe.zahl, Math.floor((150 - v.andacht) / 130 * v.gabe.zahl * 1.5)) : v.gabe.zahl;
      for (let i = 0; i < da; i++) { const a = i * 2.39996, r = v.altar.r * 0.5 + 0.35 + (i % 3) * 0.3, x = v.altar.x + Math.cos(a) * r, z = v.altar.z + Math.sin(a) * r; lege(f, x, sim.welt.h(x, z) + kruemmung(x, z), z, a * 3, 0.82 + (i % 4) * 0.08); }
      if (v.andacht > 0) for (const w of sim.wesen) if (w.volk === v.id && w.kommt && !w.betet && w.andachtNr === v.andachtNr && w.id % 2 === 0) { const o = orte.get(w.id), r = gang.get(w.id)?.r ?? w.r; if (o) lege(f, o.x + Math.cos(r) * 0.2, o.y + 0.46, o.z + Math.sin(r) * 0.2, r, 0.8); }
    }
    for (const k in this.gaben) this.gaben[k].instanceMatrix.needsUpdate = true;
  }

  // laeuft: In der Pause stehen Wagen, Zugtiere, Mühlen und Windräder still
  bild(zeit, sim, laeuft = true, blick = null) {
    const echt = Math.min(0.1, Math.max(0, zeit - (this.zeit ?? zeit))), dt = laeuft ? echt : 0, fahrt = U.uVerkehr.value += dt, m = this.m, e = this.e, q = this.q, p = this.p, s = this.s; this.zeit = zeit;
    this.raeder.forEach((r, i) => { if (this.drehen[i]) this.lose.setze(this.drehen[i], m.compose(p.set(r.x, r.y, r.z), q.setFromEuler(e.set(0, r.rot, fahrt * r.tempo + r.x)), s.setScalar(r.gr))); });
    this.stadt.bild(dt, sim); if (blick) this.fest.freieSicht(blick.k.position, blick.ziel, blick.dist < 220 && !blick.ort.fern, blick.dist < 34, blick.folge !== null, echt);
    // Nah- und Fernfassungen nachziehen, dabei höchstens wenige Millisekunden bauen
    if ((this.uhr -= echt) <= 0) this.uhr = this.fest.stufen(GUETE.gras >= 1 ? 5 : 3) || this.lose.stufen(3) ? 0.03 : 0.2;
  }
}
