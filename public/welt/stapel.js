// Viele verschiedene Formen in einem einzigen Zeichenaufruf: ein BatchedMesh mit naher und ferner Fassung je Form.
// Formen entstehen erst, wenn sie gebraucht werden, und höchstens einige je Bild, damit nichts ruckelt.
import * as THREE from 'three';
import { DETAIL, fuege, schattenMaterial } from './formen.js';
import { GUETE } from './guete.js';

// Feinheit der nahen Fassung und Entfernung, ab der die einfache genügt
export const FEIN = GUETE.gras >= 1 ? { k: 1, weit: 72 } : GUETE.gras >= 0.6 ? { k: 0.85, weit: 55 } : GUETE.gras > 0.3 ? { k: 0.65, weit: 40 } : { k: 0.5, weit: 26 };

// Verdeckt ein Bau (Mitte px, py, pz vom Auge aus, Halbmesser R, Höhe H) den Blick entlang (dx, dy, dz)? 1 ja, 0 nein
export function verdeckt(px, pz, py, R, H, dx, dy, dz, l2, folgt, nah = true) {
  const da = Math.hypot(px, pz); if (da < R * 0.85 + 1.1 && py + H > -0.5 && py < 1) return 1;      // das Auge steckt darin oder klebt an der Wand
  if (!nah) return 0;
  const t = (px * dx + pz * dz) / l2, z = Math.hypot(px - dx, pz - dz); if (z < R * (folgt ? 0.55 : 1.0)) return 0; if (t <= 0 || t > 1) return 0;      // der Blickpunkt liegt in ihm selbst
  const q = Math.abs(px * dz - pz * dx) / Math.sqrt(l2), halb = Math.sqrt(Math.max(0, R * R - q * q)) / Math.sqrt(l2); if (q > R * 0.9 + 0.35) return 0;
  return py + H > dy * Math.min(1, t + halb) - 0.15 ? 1 : 0;
}

export class Stapel extends THREE.BatchedMesh {
  constructor(szene, mat, stellen, punkte, grenze = 1e9) {
    super(stellen, punkte, Math.round(punkte * 1.9), mat); this.formen = new Map(); this.stuecke = new Set(); this.kam = null; this.grenze = grenze;
    this.castShadow = this.receiveShadow = true; this.frustumCulled = false; this.customDepthMaterial = schattenMaterial(); this.vier = new THREE.Vector4(); szene.add(this);
  }
  onBeforeRender(r, s, kam, g, m, gr) { this.kam = kam; super.onBeforeRender(r, s, kam, g, m, gr); }
  // eng: Äcker bestehen aus Tausenden Halmen, einzeln zu sehen sind sie nur aus der Nähe
  // Eine Form anmelden. Gebaut wird zuerst die ferne Fassung, die nahe erst, wenn jemand nah genug ist.
  form(name, bau, einfach = false) { let f = this.formen.get(name); if (!f) this.formen.set(name, f = { name, bau, nah: -1, fern: -1, hoch: 1, zahl: 0, einfach, eng: name.startsWith('feld') ? 0.2 : 1 }); return f; }
  _baue(f, nah) {
    if (f[nah ? 'nah' : 'fern'] >= 0) return; Object.assign(DETAIL, nah ? { k: FEIN.k, fern: false } : { k: 0.45, fern: true }); let g; try { g = fuege(f.bau()); } finally { Object.assign(DETAIL, { k: 1, fern: false }); }
    const p = g.attributes.position.count, i = g.index.count; if (this.unusedVertexCount < p || this.unusedIndexCount < i) this._platz(p, i, f);
    f[nah ? 'nah' : 'fern'] = this.addGeometry(g); g.computeBoundingBox(); f.hoch = g.boundingBox.max.y; f.breit = Math.max(g.boundingBox.max.x, -g.boundingBox.min.x, g.boundingBox.max.z, -g.boundingBox.min.z); f.quer = Math.max(g.boundingBox.max.x, -g.boundingBox.min.x); f.vorn = g.boundingBox.max.z; f.hinten = g.boundingBox.min.z; g.dispose();
  }
  // Ist der Speicher voll, fliegen zuerst ungenutzte Formen hinaus, erst dann wächst der Puffer
  _platz(p, i, neu) {
    if (this._maxVertexCount > this.grenze * 0.5) { for (const f of this.formen.values()) if (!f.zahl && f !== neu) { for (const k of ['nah', 'fern']) if (f[k] >= 0) this.deleteGeometry(f[k]); this.formen.delete(f.name); } this.optimize(); }
    const v = this._maxVertexCount, d = this._maxIndexCount; if (this.unusedVertexCount < p || this.unusedIndexCount < i) this.setGeometrySize(Math.max(Math.ceil(v * 1.5), v + p), Math.max(Math.ceil(d * 1.5), d + i));
  }
  // Ein Stück hinstellen: gibt einen Griff zurück, mit dem man es versetzen oder wegnehmen kann. weit: ab da unsichtbar
  stelle(f, m, farbe, weit = 1e9) {
    if (this.instanceCount >= this.maxInstanceCount - 1) this.setInstanceCount(Math.ceil(this.maxInstanceCount * 1.5));
    if (f.fern < 0 && f.nah < 0) this._baue(f, f.einfach); const nah = f.fern < 0;
    const st = { f, nr: this.addInstance(nah ? f.nah : f.fern), x: 0, y: 0, z: 0, gr: 1, gh: 1, r: 1, g: 1, b: 1, schnitt: 1, weg: 0, stufe: 0, nah, weit: weit * weit, da: true }; f.zahl++; this.stuecke.add(st); this.setze(st, m); this.faerbe(st, farbe); return st;
  }
  // schnitt: 1 ganz, sonst siehe SCHNITT in formen.js
  faerbe(st, c, schnitt = 1) { st.r = c ? c.r : 1; st.g = c ? c.g : 1; st.b = c ? c.b : 1; st.schnitt = schnitt; this._farbe(st); }
  _farbe(st) { this.setColorAt(st.nr, this.vier.set(st.r, st.g, st.b, st.schnitt + st.stufe * 100)); }
  setze(st, m) { const e = m.elements; st.x = e[12]; st.y = e[13]; st.z = e[14]; st.gr = Math.hypot(e[0], e[2]); st.gh = Math.abs(e[5]); this.setMatrixAt(st.nr, m); }
  // Steht etwas zwischen Auge und Blickpunkt oder das Auge mitten in einem Haus, löst es sich bis auf die Grundmauern auf.
  // auge, ziel: Orte in der Szene, an: überhaupt prüfen, nah: auch was nur im Weg steht. Worauf man gerade schaut, bleibt stehen, außer man folgt jemandem
  freieSicht(auge, ziel, an, nah, folgt, dt) {
    if (!an && !this.offen) return; if ((this.takt = (this.takt || 0) + 1) % 3) { this.rest = (this.rest || 0) + dt; return; } dt = Math.min(0.2, dt + (this.rest || 0)); this.rest = 0; const dx = ziel.x - auge.x, dz = ziel.z - auge.z, dy = ziel.y - auge.y, l2 = dx * dx + dz * dz || 1e-6, weit = Math.sqrt(l2) + 4; let offen = 0;
    // Nur die Nachbarschaft zählt: alle halbe Sekunde neu gesucht, was sich gerade auflöst, bleibt dabei
    const l = this.nahe ||= [], um = nah ? weit + 8 : 14; if ((this.lauf = (this.lauf || 0) + 1) % 10 === 1 || Math.hypot(auge.x - this.vonX, auge.z - this.vonZ) > 6) { l.length = 0; this.vonX = auge.x; this.vonZ = auge.z; for (const st of this.stuecke) { const px = st.x - auge.x, pz = st.z - auge.z; if (st.weg || px < um && px > -um && pz < um && pz > -um) l.push(st); } }
    for (const st of l) {
      if (!this.stuecke.has(st)) continue; let soll = 0; const px = st.x - auge.x, pz = st.z - auge.z; if (an && st.da && px * px + pz * pz < weit * weit) { const R = (st.f.breit || 1) * st.gr, H = st.f.hoch * st.gh; if (H > 0.8) soll = verdeckt(px, pz, st.y - auge.y, R, H, dx, dy, dz, l2, folgt, nah); }
      if (st.weg === soll) { if (soll) offen++; continue; } st.weg += Math.max(-dt * 3.2, Math.min(dt * 3.2, soll - st.weg)); if (Math.abs(st.weg - soll) < 0.02) st.weg = soll; if (st.weg) offen++; const k = Math.round(st.weg * 8); if (k !== st.stufe) { st.stufe = k; this._farbe(st); }
    }
    this.offen = offen;
  }
  wechsle(st, f) { if (st.f === f) return; f.zahl++; if (f.fern < 0 && f.nah < 0) this._baue(f, f.einfach); st.f.zahl--; st.f = f; st.nah = f.fern < 0; this.setGeometryIdAt(st.nr, st.nah ? f.nah : f.fern); }
  weg(st) { this.deleteInstance(st.nr); st.f.zahl--; this.stuecke.delete(st); }
  // Nah oder fern? Läuft einige Male je Sekunde und baut fehlende Nahfassungen nach, aber nie länger als zeit Millisekunden
  stufen(zeit = 4) {
    if (!this.kam) return false; const p = this.kam.position, a = FEIN.weit ** 2, ende = performance.now() + zeit; let gebaut = false, offen = false;
    for (const st of this.stuecke) {
      const d = (st.x - p.x) ** 2 + (st.y - p.y) ** 2 + (st.z - p.z) ** 2, da = d < st.weit; if (da !== st.da) { st.da = da; this.setVisibleAt(st.nr, da); } if (!da || st.f.einfach) continue;
      const nah = d < (st.nah ? a * 1.2 : a) * st.f.eng; if (nah === st.nah) continue;
      if (nah && st.f.nah < 0) { if (gebaut && performance.now() > ende) { offen = true; continue; } this._baue(st.f, true); gebaut = true; }
      st.nah = nah; this.setGeometryIdAt(st.nr, nah ? st.f.nah : st.f.fern);
    }
    return offen;
  }
}
