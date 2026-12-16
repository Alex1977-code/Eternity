// Beschriftung und Auskunft zur bewohnten Erde, sichtbar aus der Ferne.
import * as THREE from 'three';
import { R, U, ERDMATRIX, ERDMATRIX_INV, INSELRICHTUNG } from '../welt/gemeinsam.js';
import { REGIONEN, reichBei, imKrieg, nachbarn } from '../sim/weltreiche.js';
import { staat } from '../sim/politik.js';
import { reichNom, reichDat } from '../sim/grammatik.js';

const neu = (t, k, text) => { const e = document.createElement(t); if (k) e.className = k; if (text !== undefined) e.textContent = text; return e; };
export const leute = (mio) => (mio >= 1000 ? `${(mio / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 })} Mrd.` : mio >= 1 ? `${mio.toLocaleString('de-DE', { maximumFractionDigits: mio < 10 ? 1 : 0 })} Mio.` : Math.round(mio * 1e6).toLocaleString('de-DE'));
// Richtung eines Landes im gerade gültigen Bezugssystem; null = die Insel
export const lokal = (i) => (i === null ? INSELRICHTUNG.clone() : new THREE.Vector3(...REGIONEN[i].dir)).applyMatrix3(ERDMATRIX_INV);
export const naheInsel = (richtung) => richtung.clone().applyMatrix3(ERDMATRIX).angleTo(INSELRICHTUNG);
export function regionBei(richtung) { const e = richtung.clone().applyMatrix3(ERDMATRIX); let b = 0, d = -2; REGIONEN.forEach((r, i) => { const k = e.x * r.dir[0] + e.y * r.dir[1] + e.z * r.dir[2]; if (k > d) { d = k; b = i; } }); return Math.acos(Math.min(1, d)) < 0.42 ? b : null; }

export class Weltbild {
  constructor(schicht, klick) {
    this.l = REGIONEN.map((r, i) => { const el = neu('button', 'ort'); el.type = 'button'; el.append(neu('b', '', r.name), neu('span')); el.onclick = () => klick(i); schicht.append(el); return el; });
    this.p = new THREE.Vector3(); this.uhr = 0;
  }
  bild(sim, kamera, dt, b, h, rand = { l: 350, r: 340, o: 60, u: 120 }) {
    const weit = U.uKamHoehe.value > 1500 && sim.erde.reiche.length > 0, text = (this.uhr -= dt) < 0; if (text) this.uhr = 0.5;
    const oben = this.o ||= new THREE.Vector3(); oben.set(kamera.position.x, kamera.position.y + R, kamera.position.z); const D = oben.length(); oben.divideScalar(D); const belegt = [];
    const reihe = REGIONEN.map((r) => r.i).sort((x, y) => (sim.erde.regionen[y]?.ew || 0) - (sim.erde.regionen[x]?.ew || 0));
    for (const i of reihe) {
      const el = this.l[i], d = sim.erde.regionen[i], n = lokal(i); let da = weit && d && n.dot(oben) > R / D + 0.07;
      if (da) { this.p.copy(n).multiplyScalar(R); this.p.y -= R; this.p.project(kamera); const x = (this.p.x + 1) / 2 * b, y = (1 - this.p.y) / 2 * h; if (x < rand.l || x > b - rand.r || y < rand.o || y > h - rand.u || belegt.some(([q, w]) => Math.abs(q - x) < 116 && Math.abs(w - y) < 40)) da = false; else { belegt.push([x, y]); el.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) translate(-50%, -50%)`; } }
      el.hidden = !da; if (da && text) { const re = reichBei(sim, i), k = imKrieg(sim, i); el.style.setProperty('--f', `hsl(${re.farbe * 360} 70% 62%)`); el.lastChild.textContent = `${leute(d.ew)}${k ? ', Krieg' : d.seuche ? ', Seuche' : d.hunger > 0.3 ? ', Hunger' : d.druck > 0.92 ? ', überfüllt' : ''}`; el.classList.toggle('krieg', k); }
    }
  }
}
export function regionKarte(sim, i) {
  const d = sim.erde.regionen[i], r = REGIONEN[i]; if (!d) return { titel: r.name, unter: 'unbewohnt', zeilen: [], text: 'Hier lebt noch niemand.' };
  const re = reichBei(sim, i), f = sim.erde.reiche.filter((q) => re.krieg[q.id]).map((q) => reichNom(q)), nb = nachbarn(i, sim.erde.stufe).map((k) => reichBei(sim, k)).filter((q) => q && q !== re);
  const freund = [...new Set(nb)].sort((a, b) => re.beziehung[b.id] - re.beziehung[a.id]), zu = d.druck > 1 ? 'Das Land ist überfüllt, die Menschen hungern und wollen weg.' : d.druck > 0.85 ? 'Es wird eng, der Streit um Land nimmt zu.' : d.druck < 0.35 ? 'Hier ist noch viel Platz.' : '';
  return { titel: r.name, unter: `gehört zu ${reichDat(re)}`, text: `${staat(re).name}. ${leute(d.ew)} Menschen. ${zu} ${f.length ? `Krieg gegen ${f.join(' und ')}.` : freund.length ? `Bester Nachbar: ${reichNom(freund[0])}.` : ''}${d.hunger > 0.2 ? ' Die Ernte reicht nicht, Menschen hungern.' : ''}${d.seuche ? ' Eine Seuche geht um.' : ''}`, zeilen: [['Ernährung', Math.min(1, d.satt ?? 0.9), (d.satt ?? 1) < 0.8 ? 'var(--zorn)' : '#c8b45a'], ['Auslastung', Math.min(1, d.druck || 0), d.druck > 0.85 ? 'var(--zorn)' : '#d9c9a3'], ['Stimmung', d.stimmung, 'var(--segen)'], ['Glaube an dich', d.glaube, 'var(--gold)'], ['Rückhalt', re.halt ?? 0.6, 'var(--text)'], ['Ungleichheit', re.ungleich ?? 0.3, '#c99a7a']] };
}
