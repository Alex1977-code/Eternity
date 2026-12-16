// Übersetzt Shader im Hintergrund, statt das Spiel anzuhalten. Der einzige Ort dafür:
// 1. Was das erste Bild braucht (alles). Solange bleibt das Standbild stehen und die Bedienung frei.
// 2. Was später kommt (nebenher): Tiere, Menschen, Häuser, ihre Schatten, Taten, eines nach dem anderen.
// 3. Was trotzdem unerwartet auftaucht (schau), erscheint erst, wenn sein Shader fertig ist: kein Ruckler.
import * as THREE from 'three';
import { FullScreenQuad } from '../vendor/postprocessing/Pass.js';

const istBild = (t) => t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && t.version > 0 && t.image;
const istLeer = (o) => o.isInstancedMesh && o.count === 0 || o.isBatchedMesh && o.instanceCount === 0;
export class Vorwaermer {
  // ziel: Bildspeicher, in den die Szene gezeichnet wird (bestimmt die Shader-Fassung mit)
  constructor(renderer, szene, kamera, ziel) {
    Object.assign(this, { r: renderer, szene, kamera, ziel }); this.kennt = new WeakMap(); this.warten = new Map(); this.neben = new Set(); this.lager = []; this.rufe = []; this.leer = new THREE.Scene(); this.tiefen = new Map(); this.halter = []; this.fertig = false; this.zahl = 0; this.gesamt = 1;
    this.leise = renderer.extensions.has('KHR_parallel_shader_compile'); this.breite = Math.max(2, Math.min(5, Math.floor((globalThis.navigator?.hardwareConcurrency || 4) / 2) - 1));      // so viele zugleich, der Rest des Geräts gehört dem Spiel
    // Schattendurchgang: wie im Renderer selbst, also ohne Nebel und Himmel, aber mit denselben Lichtern
    this.schatten = Object.create(szene, { fog: { value: null }, environment: { value: null }, background: { value: null } });
  }
  eig(m) { return this.r.properties.get(m); }
  // Ein Netz samt Schattenfassung übersetzen lassen. Kehrt sofort zurück
  uebersetze(o, ziel = this.ziel, szene = this.szene) {
    const alt = this.r.getRenderTarget(), l = []; this.r.setRenderTarget(ziel); this.r.compile(o, this.kamera, szene); for (const m of [o.material].flat()) { const p = this.eig(m).currentProgram; if (p) l.push(p); }
    if (o.castShadow && szene === this.szene) { const m = this.tiefe(o), q = Object.create(o, { material: { value: m }, children: { value: [] } }); this.r.setRenderTarget(this.ziel); this.r.compile(q, this.kamera, this.schatten); const p = this.eig(m).currentProgram; if (p) l.push(p); }
    this.r.setRenderTarget(alt); return l;
  }
  // Der Renderer stellt Seite und Bild des Schattenmaterials je Netz neu ein, also auch hier
  tiefe(o) {
    const m = [o.material].flat()[0], s = m.shadowSide ?? [THREE.BackSide, THREE.FrontSide, THREE.DoubleSide][m.side]; if (o.customDepthMaterial) { o.customDepthMaterial.side = s; return o.customDepthMaterial; }
    const k = `${s}${m.map || m.alphaMap ? m.uuid : ''}`; let t = this.tiefen.get(k); if (!t) { t = new THREE.MeshDepthMaterial({ side: s, map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest }); this.tiefen.set(k, t); } return t;
  }
  // Dasselbe Netz braucht einen neuen Shader, sobald es Farben je Stück bekommt oder sich sein Material ändert
  neu(o) { const m = o.material, f = (o.instanceColor ? 1 : 0) + (o._colorsTexture ? 2 : 0) + (o.castShadow ? 4 : 0), k = this.kennt.get(o); if (k && k.m === m && k.f === f && k.v === m.version) return false; if (k) Object.assign(k, { m, f, v: m.version, l: null }); else this.kennt.set(o, { m, f, v: m.version }); return true; }
  // Vollbilddurchgänge der Nachbearbeitung: [Material, letzter]. Der letzte schreibt auf den Schirm und braucht eine eigene Fassung
  durchgaenge(l) { for (const [m, letzter] of l) { if (!m) continue; const n = new FullScreenQuad(m)._mesh; this.halter.push(n); for (const p of this.uebersetze(n, letzter ? null : this.ziel, this.leer)) this.warten.set(p, null); } }
  // Vor jedem Bild: Ist etwas Sichtbares dazugekommen? Das Durchzählen kostet fast nichts. verstecke: bis zum fertigen Shader unsichtbar lassen
  // Auch ein leeres Netz (count 0) verlangt beim Zeichnen seinen Shader, deshalb bleibt es bis dahin ebenfalls versteckt
  schau(verstecke = true) {
    const L = this.versteckt ||= [], weg = (o) => { L.push([o, o.layers.mask]); o.layers.mask = 0; }, sieh = (o) => {
      if (!o.visible) return; if (o.material && o.layers.mask !== 0) {
        if (!this.kennt.has(o) && istLeer(o)) weg(o); else if (this.neu(o) || this.kennt.get(o).l) { const k = this.kennt.get(o), offen = (k.l || this.uebersetze(o)).filter((p) => !this.bereit(p)); k.l = offen.length ? offen : null; if (offen.length) { if (verstecke) weg(o); else for (const p of offen) this.warten.set(p, null); } }
      } for (const k of o.children) sieh(k);
    }; sieh(this.szene);
    if (L.length) this.versteckt = L.filter(([o, maske]) => { if (!this.kennt.has(o)) { if (istLeer(o)) return true; this.neu(o); this.kennt.get(o).l = this.uebersetze(o); } const k = this.kennt.get(o); if (k.l?.some((p) => !this.bereit(p))) return true; k.l = null; o.layers.mask = maske; return false; });
  }
  // ---------- Nebenher ----------
  // Ein Netz oder eine ganze Gruppe übersetzen lassen und danach fertig() rufen. leer: Vollbilddurchgang, der ohne Lichter gezeichnet wird. Wird es vorher sichtbar, wartet schau auf k.l
  waerme(o, fertig = null, leer = false) { const l = []; o.traverse((q) => { if (!q.material) return; const n = this.uebersetze(q, this.ziel, leer ? this.leer : this.szene); l.push(...n); if (!leer) { this.neu(q); this.kennt.get(q).l = n; } }); for (const p of l) if (!p.benutzt) this.neben.add(p); if (fertig) this.rufe.push([l, fertig]); return l; }
  // liste: Netze oder Funktionen, die Netze liefern (auch keins), in der Reihenfolge, in der sie gebraucht werden. Danach kommt, was unsichtbar in der Szene wartet
  async nebenher(liste) {
    this.lager.push(...liste); if (this.an) return; this.an = true;
    for (;;) {
      await new Promise((ja) => { setTimeout(ja, this.lager.length || this.neben.size || this.rufe.length ? 25 : 500); }); if (document.hidden) continue; this._pruefe();
      if (this.neben.size >= this.breite || !this.fertig && (this.warten.size > 2 || this.neben.size > 1)) continue;      // das erste Bild geht vor
      const e = this.lager.length ? this.lager.shift() : this._rest(); if (!e) continue;
      try { for (const o of [typeof e === 'function' ? e() : e].flat()) if (o?.isObject3D) { if (!o.parent) this.halter.push(o); this.waerme(o); } } catch (x) { console.warn('Vorwärmen:', x); }      // halter: sonst wirft Three.js die Programme wieder weg
    }
  }
  // Wird jetzt schon gebraucht: an die Spitze der Warteliste
  vor(o) { const i = this.lager.indexOf(o); if (i > 0) { this.lager.splice(i, 1); this.lager.unshift(o); } }
  // Fertiges abhaken. Der erste Gebrauch (Uniforms lesen) kostet noch einmal ein paar Millisekunden und wird hier vorweggenommen, höchstens einer je Schritt
  _pruefe() {
    for (const p of this.neben) if (!this.leise || this.bereit(p)) { this.neben.delete(p); if (p.program && !p.benutzt) { p.benutzt = true; p.getUniforms(); p.getAttributes(); break; } }
    if (this.rufe.length) this.rufe = this.rufe.filter(([l, fertig]) => { if (l.some((p) => !this.bereit(p) || this.neben.has(p))) return true; fertig(); return false; });
  }
  _rest() { let e = null; this.szene.traverse((o) => { if (!e && o.material && !this.kennt.has(o)) e = o; }); return e; }
  istBereit(m) { const p = this.r.properties.has(m) && this.eig(m).currentProgram; return !!p && this.bereit(p); }
  bereit(p) { return p.program === undefined || p.isReady(); }
  // Alles zeigen, was noch versteckt ist
  zeige() { for (const [o, maske] of this.versteckt || []) o.layers.mask = maske; this.versteckt = []; }
  // Ein Schritt: was ist inzwischen fertig? Ohne die Erweiterung wird je Schritt genau ein Shader abgewartet
  schritt() {
    this.gesamt = Math.max(this.gesamt, this.warten.size); let einer = !this.leise;
    for (const p of [...this.warten.keys()]) { if (einer && p.program) { const gl = this.r.getContext(); gl.getProgramParameter(p.program, gl.LINK_STATUS); einer = false; this.warten.delete(p); } else if (this.leise && this.bereit(p)) this.warten.delete(p); }
    this.zahl = this.gesamt - this.warten.size; return this.warten.size;
  }
  // Bilder der Materialien, die schon geladen sind und noch nicht auf der Grafikkarte liegen
  bilder() { const s = new Set(), nimm = (v) => { if (istBild(v)) s.add(v); else if (Array.isArray(v)) v.forEach(nimm); }; this.szene.traverse((o) => { for (const m of o.material ? [o.material].flat() : []) { for (const v of Object.values(m)) nimm(v); for (const u of Object.values(this.eig(m).uniforms || {})) nimm(u?.value); } }); return [...s]; }
  // Bis alles bereit ist. melde(Anteil 0..1) nach jedem Schritt, hoechstens: Sekunden, danach geht es auch so weiter
  async alles(melde = () => {}, hoechstens = 120) {
    this.seit ||= performance.now(); const pause = () => new Promise((ja) => { setTimeout(ja, this.leise ? 60 : 0); }), ende = performance.now() + hoechstens * 1000;
    while (this.schritt() && performance.now() < ende) { melde(0.5 * this.zahl / this.gesamt + 0.42 * (1 - Math.exp((this.seit - performance.now()) / 12000))); await pause(); }      // Ein einzelner großer Shader braucht oft länger als alle anderen, deshalb zählt auch die Zeit
    for (const t of this.bilder()) { this.r.initTexture(t); await new Promise((ja) => { setTimeout(ja, 0); }); } melde(1);
  }
}
