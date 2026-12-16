// Kleine Zeichen über den Köpfen: ein Herz, wenn zwei sich finden, ein Gewitterwölkchen, wenn es kracht.
// Dezent: nur aus der Nähe, höchstens drei zugleich, kurz und halb durchsichtig. Alles andere zeigen die Haltungen.
import * as THREE from 'three';

const DAUER = 1.5, WEIT = 42;
function bild(male) { const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'); k.lineJoin = k.lineCap = 'round'; male(k); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const herz = (k) => { k.beginPath(); k.moveTo(64, 108); k.bezierCurveTo(10, 72, 14, 24, 42, 24); k.bezierCurveTo(54, 24, 62, 33, 64, 42); k.bezierCurveTo(66, 33, 74, 24, 86, 24); k.bezierCurveTo(114, 24, 118, 72, 64, 108); k.closePath(); k.shadowColor = 'rgba(60,0,10,.5)'; k.shadowBlur = 8; const g = k.createLinearGradient(30, 20, 90, 110); g.addColorStop(0, '#ff8f9a'); g.addColorStop(1, '#d42a4a'); k.fillStyle = g; k.fill(); k.shadowBlur = 0; k.fillStyle = 'rgba(255,255,255,.55)'; k.beginPath(); k.ellipse(42, 42, 9, 6, -0.7, 0, 7); k.fill(); };
const wolke = (k) => { k.shadowColor = 'rgba(0,0,0,.45)'; k.shadowBlur = 8; const g = k.createLinearGradient(0, 20, 0, 80); g.addColorStop(0, '#8b93a4'); g.addColorStop(1, '#4c5364'); k.fillStyle = g; k.beginPath(); for (const [x, y, r] of [[40, 56, 20], [62, 44, 24], [86, 54, 20], [64, 62, 22]]) { k.moveTo(x + r, y); k.arc(x, y, r, 0, 7); } k.fill(); k.shadowBlur = 0; k.fillStyle = '#ffd34d'; k.beginPath(); k.moveTo(66, 68); k.lineTo(50, 94); k.lineTo(62, 94); k.lineTo(56, 116); k.lineTo(82, 86); k.lineTo(68, 86); k.lineTo(76, 68); k.closePath(); k.fill(); };
export const zeichenFuer = (art, wurf = Math.random()) => (art === 'paar' || art === 'bund' || art === 'flirt' && wurf < 0.3 ? 'herz' : art === 'streit' || art === 'eifersucht' && wurf < 0.6 ? 'wolke' : '');

export class Zeichen {
  constructor(szene) { this.szene = szene; this.l = []; this.orte = null; }
  vorrat() { if (!this.l.length) this._anfang(); return []; }      // für ui/vorwaermen.js
  _anfang() { const T = { herz: bild(herz), wolke: bild(wolke) }; this.T = T; for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.herz, transparent: true, opacity: 0, depthWrite: false, fog: false })); s.renderOrder = 9; s.visible = false; this.szene.add(s); this.l.push({ s, t: 9, a: 0, b: 0, x: 0, y: 0, z: 0, art: '' }); } }
  neu(e, auge, y) {
    const art = zeichenFuer(e.art); if (!art || (auge.x - e.x) ** 2 + (auge.y - y) ** 2 + (auge.z - e.z) ** 2 > WEIT * WEIT) return; if (!this.l.length) this._anfang(); const o = this.l.find((q) => q.t >= DAUER); if (!o || this.l.some((q) => q.t < DAUER && (q.a === e.a || q.a === e.b))) return;
    Object.assign(o, { t: 0, a: e.a, b: e.b, x: e.x, y: y + 1.1, z: e.z, art }); if (o.s.material.map !== this.T[art]) { o.s.material.map = this.T[art]; o.s.material.needsUpdate = true; }
  }
  bild(dt, kamera) {
    for (const o of this.l) {
      if (o.t >= DAUER) { o.s.visible = false; continue; } o.t += dt; const k = Math.min(1, o.t / DAUER), a = this.orte?.get(o.a), b = this.orte?.get(o.b); if (a && !a.innen) { o.x = b && !b.innen ? (a.x + b.x) / 2 : a.x; o.y = Math.max(a.y, b && !b.innen ? b.y : a.y) + 1.12; o.z = b && !b.innen ? (a.z + b.z) / 2 : a.z; }
      const s = o.s, d = kamera.position.distanceTo(s.position.set(o.x, o.y + 0.5 * (1 - (1 - k) ** 2), o.z)), auf = Math.min(1, k * 6), g = Math.max(0.26, d * 0.019) * (0.6 + 0.4 * auf + (o.art === 'herz' ? 0.08 * Math.sin(o.t * 9) : 0)); s.visible = true; s.scale.setScalar(g); s.material.rotation = o.art === 'wolke' ? Math.sin(o.t * 22) * 0.09 * (1 - k) : 0; s.material.opacity = 0.75 * auf * (1 - Math.max(0, k - 0.65) / 0.35);
    }
  }
}
