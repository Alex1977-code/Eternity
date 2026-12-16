// Viele gleiche Gestalten in einem Zeichenaufruf: Alle Werte einer Figur liegen hintereinander in EINEM Puffer.
// So geht je Netz und Bild nur ein Stück Speicher zur Grafikkarte statt eines je Eigenschaft, und es wächst, wenn es voll wird.
import * as THREE from 'three';

export class Instanzen {
  // felder: [[Name im Shader, Zahl der Werte], …]. Davor stehen immer die Matrix (16) und die Farbe (3)
  constructor(szene, name, g, stoff, schatten, zahl, felder, tiefe = null) {
    this.szene = szene; this.name = name; this.g = g; this.stoff = stoff; this.schatten = schatten; this.felder = felder; this.tiefe = tiefe; this.breit = 19 + felder.reduce((s, f) => s + f[1], 0); this.i = 0; this.n = null; this._neu(zahl);
  }
  _neu(zahl) {
    const alt = this.n, A = new Float32Array(zahl * this.breit); if (this.A) A.set(this.A); this.A = A; this.zahl = zahl; const p = this.p = new THREE.InstancedInterleavedBuffer(A, this.breit, 1).setUsage(THREE.DynamicDrawUsage), n = new THREE.InstancedMesh(this.g, this.stoff, 1);
    n.instanceMatrix = new THREE.InterleavedBufferAttribute(p, 16, 0); n.instanceColor = new THREE.InterleavedBufferAttribute(p, 3, 16); let o = 19; for (const [name, s] of this.felder) { this.g.setAttribute(name, new THREE.InterleavedBufferAttribute(p, s, o)); o += s; }
    this.g._maxInstanceCount = undefined; n.count = 0; n.frustumCulled = false; n.castShadow = this.schatten; n.receiveShadow = !this.stoff.isMeshBasicMaterial; if (this.schatten && this.tiefe) n.customDepthMaterial = this.tiefe; n.name = this.name; n.visible = false; this.szene.add(n); this.n = n; this.bereich = { start: 0, count: 0 };
    if (alt) { this.szene.remove(alt); alt.dispatchEvent({ type: 'dispose' }); }      // alt.dispose() verlangt eigene Puffer je Eigenschaft
  }
  // Platz für eine weitere Figur: Anfang ihrer Werte im Puffer A
  platz() { if (this.i >= this.zahl) this._neu(this.zahl * 2); return this.i++ * this.breit; }
  leer() { this.i = 0; }
  // Nur den benutzten Anfang hochladen
  fertig() { const n = this.n; n.count = this.i; n.visible = this.i > 0; if (!this.i) return; const b = this.bereich; b.count = this.i * this.breit; if (!this.p.updateRanges.length) this.p.updateRanges.push(b); this.p.needsUpdate = true; }
}
