// Stufenloser Blick vom Weltall bis zum einzelnen Wesen.
import * as THREE from 'three';
import { R, U, ERDMATRIX, ERDMATRIX_INV, kruemmung } from './gemeinsam.js';

const V = THREE.Vector3, { clamp, lerp, smoothstep } = THREE.MathUtils;
export const WEIT = 9000;
const ACHSE = new V();   // Erdachse, zeigt zum Nordpol

export class Blick {
  constructor(kamera, flaeche, welt) {
    this.k = kamera; this.f = flaeche; this.welt = welt;
    this.fokus = new V(0, 1, 0);          // Blickpunkt als Richtung vom Erdmittelpunkt
    this.dist = WEIT; this.distZ = WEIT; this.winkel = 0.5; this.winkelZ = 0.5; this.neigung = 0.62; this.neigungZ = 0.62;
    this.tasten = new Set(); this.folge = null; this.zeiger = new Map(); this.bewegt = 0; this.ruhe = 5; this.flug = null;
    this._eingabe();
  }
  _eingabe() {
    const f = this.f;
    f.addEventListener('contextmenu', (e) => e.preventDefault());
    f.addEventListener('pointerdown', (e) => { f.setPointerCapture(e.pointerId); this.zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY, knopf: e.button }); this.ruhe = e.pointerType === 'touch' ? 14 : 5; if (this.zeiger.size === 1) this.bewegt = 0; else this.bewegt = 99; if (!this.flug?.halb) this.flug = null; });
    f.addEventListener('pointermove', (e) => {
      const p = this.zeiger.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; this.bewegt += Math.abs(dx) + Math.abs(dy);
      if (this.zeiger.size === 2) {
        const [a, b] = [...this.zeiger.values()], alt = Math.hypot(a.x - b.x, a.y - b.y), aw = Math.atan2(a.y - b.y, a.x - b.x);
        p.x = e.clientX; p.y = e.clientY;
        this.zoom(alt / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))); const wd = Math.atan2(a.y - b.y, a.x - b.x) - aw; this.winkelZ += Math.atan2(Math.sin(wd), Math.cos(wd));
        this.neigungZ = clamp(this.neigungZ + dy * 0.0028, 0.1, 1.5); this.folge = null;      // beide Finger hoch oder runter: Blick neigen
        return;
      }
      p.x = e.clientX; p.y = e.clientY;
      if (this.bewegt < this.ruhe) return;
      if (p.knopf === 2 || p.knopf === 1 || e.ctrlKey) { this.winkelZ -= dx * 0.006; this.neigungZ = clamp(this.neigungZ + dy * 0.005, 0.1, 1.5); }
      else { this.folge = null; const s = 2 * Math.tan(this.k.fov * Math.PI / 360) * this.dist / f.clientHeight; this.schiebe(-dx * s, dy * s / Math.max(0.45, Math.sin(this.neig))); }
    });
    const weg = (e) => this.zeiger.delete(e.pointerId);
    f.addEventListener('pointerup', weg); f.addEventListener('pointercancel', weg);
    f.addEventListener('wheel', (e) => { e.preventDefault(); this.flug = null; this.zoom(Math.exp(clamp(e.deltaY, -160, 160) * 0.0016)); }, { passive: false });
    addEventListener('keydown', (e) => { if (!document.querySelector('dialog[open]') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) this.tasten.add(e.key.toLowerCase()); });
    addEventListener('keyup', (e) => this.tasten.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.tasten.clear());
  }
  zoom(f) { this.distZ = clamp(this.distZ * f, 7, 14000); }

  // Achsen auf der Kugel am Blickpunkt
  rahmen() {
    ACHSE.set(0, 0, 1).applyMatrix3(ERDMATRIX_INV);
    const oben = this.fokus, nord = ACHSE.clone().addScaledVector(oben, -ACHSE.dot(oben));
    if (nord.lengthSq() < 1e-6) nord.set(1, 0, 0);
    nord.normalize();
    const ost = new V().crossVectors(nord, oben), c = Math.cos(this.winkel), s = Math.sin(this.winkel);
    return { oben, vor: nord.clone().multiplyScalar(c).addScaledVector(ost, s), rechts: ost.clone().multiplyScalar(c).addScaledVector(nord, -s) };
  }
  schiebe(rechts, vor) {
    const a = this.rahmen(), v = a.rechts.multiplyScalar(rechts / R).addScaledVector(a.vor, vor / R), l = v.length();
    if (l < 1e-9) return;
    const w = Math.min(l, 0.5);
    this.fokus.multiplyScalar(Math.cos(w)).addScaledVector(v.divideScalar(l), Math.sin(w)).normalize();
  }
  // x kann auch eine Richtung vom Erdmittelpunkt sein
  zu(x, z, dist = this.distZ, dauer = 1.6, mehr = {}) {
    const y = x.isVector3 ? 0 : kruemmung(x, z) + R;
    const bogen = (n) => { const w = this.fokus.angleTo(n); return w > 0.12 ? Math.min(6500, w * R * 1.25) : 0; };
    this.flug = { halb: mehr.halb, ende: mehr.ende, t: 0, dauer, von: this.fokus.clone(), nach: x.isVector3 ? x.clone().normalize() : new V(x, y, z).normalize(), d0: this.dist, d1: dist, w0: this.winkel, w1: mehr.winkel ?? this.winkel, n0: this.neigung, n1: mehr.neigung ?? this.neigungZ };
    this.flug.bogen = bogen(this.flug.nach);
  }
  // Blickpunkt erdfest merken, während der Ursprung verlegt wird
  umsetzen(fn) {
    const e = this.fokus.clone().applyMatrix3(ERDMATRIX), n = this.flug && [this.flug.von.clone().applyMatrix3(ERDMATRIX), this.flug.nach.clone().applyMatrix3(ERDMATRIX)]; fn();
    this.fokus.copy(e.applyMatrix3(ERDMATRIX_INV)).normalize(); if (n) { this.flug.von.copy(n[0].applyMatrix3(ERDMATRIX_INV)); this.flug.nach.copy(n[1].applyMatrix3(ERDMATRIX_INV)); }
    this.folge = null; this.hoch = null;
  }
  get ort() { return { x: this.fokus.x * R, z: this.fokus.z * R, fern: this.fokus.y < 0.99 }; }

  bild(dt, beben, orte) {
    const t = this.tasten, schritt = this.dist * 0.9 * dt;
    let dx = 0, dz = 0;
    if (t.has('a') || t.has('arrowleft')) dx--; if (t.has('d') || t.has('arrowright')) dx++;
    if (t.has('w') || t.has('arrowup')) dz++; if (t.has('s') || t.has('arrowdown')) dz--;
    if (dx || dz) { this.flug = null; this.folge = null; this.schiebe(dx * schritt, dz * schritt); }
    if (t.has('q')) this.winkelZ -= dt * 1.4; if (t.has('e')) this.winkelZ += dt * 1.4;
    if (t.has('+')) this.zoom(1 - dt * 1.2); if (t.has('-')) this.zoom(1 + dt * 1.2);

    if (this.flug) {
      const f = this.flug; f.t += dt / f.dauer; const k = Math.min(1, f.t); if (k > 0.5 && f.halb) { const h = f.halb; f.halb = null; h(f); }
      const s = k * k * k * (k * (k * 6 - 15) + 10);
      this.fokus.copy(f.von).lerp(f.nach, s).normalize();
      this.dist = this.distZ = Math.exp(lerp(Math.log(f.d0), Math.log(f.d1), s)) + f.bogen * Math.sin(Math.PI * s); this.winkel = this.winkelZ = lerp(f.w0, f.w1, s); this.neigung = this.neigungZ = lerp(f.n0, f.n1, s);
      if (k >= 1 && this.flug === f) { this.flug = null; f.ende?.(); }
    } else if (this.folge !== null) {
      const o = orte.get(this.folge);
      if (o) this.fokus.lerp(new V(o.x, o.y + R, o.z).normalize(), Math.min(1, dt * 4)).normalize(); else this.folge = null;
    }
    const g = Math.min(1, dt * 9);
    this.dist += (this.distZ - this.dist) * g; this.winkel += (this.winkelZ - this.winkel) * g; this.neigung += (this.neigungZ - this.neigung) * g;

    // Nah heran geht es nur an der Insel, die übrige Erde hat dafür keine Bilddetails
    const fern = Math.acos(clamp(this.fokus.y, -1, 1)) * R, mind = smoothstep(fern, 110, 420) * 420;
    if (this.distZ < mind) this.distZ = mind;

    const { oben, vor, rechts } = this.rahmen(), x = oben.x * R, z = oben.z * R;
    const h = fern < 100 ? Math.max(this.welt.h(x, z), U.uMeer.value) : 0, hoch = this.hoch = (this.hoch ?? h) + (h - (this.hoch ?? h)) * Math.min(1, dt * 5);
    this.neig = lerp(this.neigung, Math.PI / 2 - 0.001, smoothstep(this.dist, 700, 4200));
    // Fluchtpunkt: P = Erdmitte + oben * (R + hoch), in lokaler Genauigkeit gerechnet
    const P = new V(x, R * (oben.y - 1), z).addScaledVector(oben, hoch + Math.min(1, this.dist / 30));
    const weg = vor.clone().multiplyScalar(-Math.cos(this.neig)).addScaledVector(oben, Math.sin(this.neig));
    const pos = P.clone().addScaledVector(weg, this.dist);
    if (Math.hypot(pos.x, pos.z) < 99 && pos.y < 60) { const b = Math.max(this.welt.h(pos.x, pos.z), U.uMeer.value + U.uWelle.value.w * 0.6) + kruemmung(pos.x, pos.z) + 1.4; if (pos.y < b) pos.y = b; }
    if (beben > 0) { const s = beben * Math.min(1.6, this.dist * 0.012); pos.add(new V((Math.random() - 0.5) * s, (Math.random() - 0.5) * s, (Math.random() - 0.5) * s)); }
    const zAchse = pos.clone().sub(P).normalize(), yAchse = new V().crossVectors(zAchse, rechts).normalize(), xAchse = new V().crossVectors(yAchse, zAchse);
    this.k.position.copy(pos);
    this.k.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAchse, yAchse, zAchse));
    const hoehe = Math.hypot(pos.x, pos.y + R, pos.z) - R;
    U.uKamHoehe.value = hoehe;
    this.k.near = clamp(hoehe * 0.03, 0.25, 120); this.k.far = hoehe + R * 3 + 2000;
    this.k.updateProjectionMatrix(); this.k.updateMatrixWorld();
  }

  // Punkt auf der Erdkugel unter dem Mauszeiger, als Richtung vom Erdmittelpunkt (lokal)
  kugel(mx, my) {
    const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(mx / this.f.clientWidth * 2 - 1, 1 - my / this.f.clientHeight * 2), this.k);
    const c = r.ray.origin.clone(); c.y += R; const d = r.ray.direction, b = c.dot(d), w = b * b - (c.lengthSq() - R * R); if (w < 0) return null;
    return c.addScaledVector(d, -b - Math.sqrt(w)).normalize();
  }
  // Wo trifft der Mausstrahl die Insel oder das Meer?
  treffer(mx, my) {
    const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(mx / this.f.clientWidth * 2 - 1, 1 - my / this.f.clientHeight * 2), this.k);
    const { origin: o, direction: d } = r.ray;
    // erst grob die Erdkugel, dann entlang des Strahls das Gelände
    const c = new V(o.x, o.y + R + 0, o.z), b = c.dot(d), q = c.lengthSq() - (R + 30) ** 2, w = b * b - q;
    if (w < 0) return null;
    let t = Math.max(0, -b - Math.sqrt(w));
    const p = new V(), schritt = Math.max(0.4, this.dist * 0.004);
    for (let i = 0; i < 900; i++, t += schritt) {
      p.copy(o).addScaledVector(d, t);
      const fern = Math.hypot(p.x, p.z);
      if (fern > R * 0.9) return null;
      const g = (fern < 99 ? Math.max(this.welt.h(p.x, p.z), U.uMeer.value) : 0) + kruemmung(p.x, p.z);
      if (p.y <= g) return { x: p.x, y: g, z: p.z };
    }
    return null;
  }
}
