// Alles zwischen den Häusern: Wege, Plätze, Brücken, Mauern, Laternen und der Verkehr.
// Die Wege liegen nicht als Bänder auf dem Boden, sondern werden vom Geländeshader selbst gemalt: Er schlägt je 2-Meter-Zelle die
// nahen Wegstücke nach und rechnet Abstand, Längslage und Kreuzungen genau aus. Nichts flackert, jede Kante bleibt scharf.
import * as THREE from 'three';
import { U, kruemmung } from './gemeinsam.js';
import { teil, kasten, rohr, kugel, kegel, setz, M } from './formen.js';
import { W, CYAN, reihe, n, pferd, rad, krug, sack, fass, leuchtpunkt, zinnen, fahne } from './beiwerk.js';
import { auto } from './haeuser.js';
import { lastwagen, PLATZ, PARKBAUM } from './stadtbauten.js';
import { GUETE } from './guete.js';
import { schein } from './schein.js';

const ZN = 100, JE = 12, FN = 400, FG = 0.5, MAXF = 5.9, SN = 64;       // Zellen je Kante, Wegstücke je Zelle, Freiraster
const streu = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const HALB = { strasse: [0.46, 0.62, 0.74, 0.8, 0.8], gasse: [0.32, 0.4, 0.46, 0.5, 0.5], bruecke: [0.5, 0.6, 0.7, 0.8, 0.8] };
const LAMPE_JE = { strasse: 3.6, gasse: 4.6 };
// Pflasterflächen rund um belebte Bauten, Halbmesser
const PFLASTER = { markt: 2.1, brunnen: 1.35, rathaus: 2.1, denkmal: 1.4, tempel: 2.1, bahnhof: 2.2, arena: 2.9, klinik: 1.7, schule: 1.7, kraftwerk: 2.1, fabrik: 2.0, startrampe: 2.7 };
const textur = (b, h, f, t = THREE.FloatType, A = Float32Array, k = 4) => { const x = new THREE.DataTexture(new A(b * h * k), b, h, f, t); x.magFilter = x.minFilter = THREE.NearestFilter; x.needsUpdate = true; return x; };
export function abstand(s, x, z) { const dx = s.bx - s.ax, dz = s.bz - s.az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l)) : 0; const ex = s.ax + dx * t - x, ez = s.az + dz * t - z; return Math.sqrt(ex * ex + ez * ez); }
// Kleinster Abstand einer Stelle zur Fläche anderer Wegstücke
const amWeg = (st, ohne, x, z, f, ab) => { for (let i = 0; i < st.length; i++) { const o = st[i], w = o.l + 3, dx = o.ax - x, dz = o.az - z; if (o !== ohne && dx < w && dx > -w && dz < w && dz > -w && abstand(o, x, z) < o.halb * f + ab) return true; } return false; };

class Netz {
  constructor() {
    this.seg = textur(SN, SN, THREE.RGBAFormat); this.zelle = textur(ZN * 3, ZN, THREE.RGBAFormat); this.hof = textur(FN / 2, FN / 2, THREE.RGFormat, THREE.UnsignedByteType, Uint8Array, 2); this.hof.magFilter = this.hof.minFilter = THREE.LinearFilter;
    this.raster = new Float32Array(FN * FN).fill(MAXF); this.hausraster = new Float32Array(FN * FN).fill(MAXF); this.stuecke = []; this.baeume = []; this.lampen = []; this.version = 0; this.zelle.image.data.fill(-1);
    Object.assign(U, { uWegSeg: { value: this.seg }, uWegZelle: { value: this.zelle }, uHof: { value: this.hof }, uWegAn: { value: 0 } });
  }
  _lies(feld, x, z) { const i = Math.round((x + 100) / FG), j = Math.round((z + 100) / FG); return i < 0 || j < 0 || i >= FN || j >= FN ? MAXF : feld[j * FN + i]; }
  // Abstand zum nächsten Haus oder Weg in Metern, 0 heißt belegt
  frei(x, z) { return this._lies(this.raster, x, z); }
  vomHaus(x, z) { return this._lies(this.hausraster, x, z); }
  // Nur neu rechnen, wenn gebaut wurde. Liefert true, wenn sich etwas geändert hat
  pruefe(sim) {
    if (this.zufV !== (sim.zuf?.version || 0)) { this.zufV = sim.zuf?.version || 0; this.stand = -1; this.bau = null; }      // T11 Zufälle: neue Piste oder neues Gleis
    if (this.sim === sim && this.stand === sim.gebaeudeVersion) { let z = 0; for (const v of sim.voelker) z += v.haeuser.length * 7 + (v.wege?.length || 0) * 131 + (v.stufe || 0) * 1009; if (z === this.zahl) return false; }
    // Fingerabdruck: Ein fertig gewordenes Haus ändert weder Wege noch Plätze, dafür lohnt kein neues Netz
    let bau = 17, zahl = 0; const misch = (x) => { bau = Math.imul(bau ^ (x | 0), 16777619); };
    for (const v of sim.voelker) {
      const w = v.wege || []; zahl += v.haeuser.length * 7 + w.length * 131 + (v.stufe || 0) * 1009; misch(v.id); misch(v.stufe);
      for (const b of v.haeuser) { misch(b.x * 100); misch(b.z * 100); misch(b.typ.length * 31 + b.typ.charCodeAt(0) + (b.ruine ? 512 : 0)); if (PFLASTER[b.typ] || b.typ === 'park') misch(((b.bau ?? 1) >= 0.5 ? 64 : 0) + (b.stufe | 0)); }
      for (const g of w) { misch((g.a?.[0] + g.b?.[0] * 3) * 100); misch((g.a?.[1] + g.b?.[1] * 3) * 100); misch((g.stufe | 0) * 8 + (g.art || '').length); }
      for (const m of v.mauern || []) { misch(m.punkte?.length); misch(m.tore?.length * 64 + (m.luecken?.length || 0)); misch((m.stufe | 0) + (m.punkte?.[0]?.[0] || 0) * 100); }
    }
    const gleich = this.sim === sim && this.bau === bau; this.zahl = zahl; if (gleich) { this.stand = sim.gebaeudeVersion; return false; }
    this.sim = sim; this.stand = sim.gebaeudeVersion; this.bau = bau; this._baue(sim); this.version++; return true;
  }
  _baue(sim) {
    const st = this.stuecke = [], enden = new Map(), key = (p) => `${Math.round(p[0] * 5)},${Math.round(p[1] * 5)}`, max = SN * SN / 2, gut = (p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]);
    const H = this.hausraster.fill(MAXF), hof = this.hof.image.data.fill(0), n0 = FN / 2;
    const stempel = (feld, x, z, r, weit) => { const R = r + weit, i0 = Math.max(0, Math.ceil((x - R + 100) / FG)), i1 = Math.min(FN - 1, Math.floor((x + R + 100) / FG)), j0 = Math.max(0, Math.ceil((z - R + 100) / FG)), j1 = Math.min(FN - 1, Math.floor((z + R + 100) / FG)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = i * FG - 100 - x, dz = j * FG - 100 - z, d = Math.max(0, Math.sqrt(dx * dx + dz * dz) - r), k = j * FN + i; if (d < feld[k]) feld[k] = d; } };
    for (const v of sim.voelker) for (const b of v.haeuser) {
      const r0 = PLATZ[b.typ] ?? 1.1; if (b.typ !== 'hafen') stempel(H, b.x, b.z, r0, 4);
      // Höfe: Wo Häuser dicht stehen, ist das Gras zertreten, später gepflastert. Zweiter Kanal: Zeitstufe
      if (b.typ === 'feld' || b.typ === 'hafen' || b.typ === 'windrad' || b.typ === 'park' || b.ruine) continue; const r = r0 + 2.0, zeit = Math.round(((v.stufe || 0) + 0.5) / 8 * 255);
      for (let j = Math.max(0, Math.floor(b.z - r + 100)); j <= Math.min(n0 - 1, b.z + r + 100); j++) for (let i = Math.max(0, Math.floor(b.x - r + 100)); i <= Math.min(n0 - 1, b.x + r + 100); i++) { const ex = i - 99.5 - b.x, ez = j - 99.5 - b.z, w = 1 - Math.sqrt(ex * ex + ez * ez) / r, k = (j * n0 + i) * 2; if (w <= 0) continue; hof[k] = Math.min(255, hof[k] + w * 250); if (hof[k + 1] < zeit) hof[k + 1] = zeit; }
    }
    this.hof.needsUpdate = true;
    for (const v of sim.voelker) {
      for (const w of v.wege || []) {
        if (st.length >= max - 60 || !gut(w.a) || !gut(w.b)) continue; const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); if (l < 0.05) continue;
        const art = HALB[w.art] ? w.art : 'gasse', stufe = Math.max(0, Math.min(4, w.stufe | 0)), s0 = enden.get(key(w.a)) || 0; enden.set(key(w.b), s0 + l);
        st.push({ ax: w.a[0], az: w.a[1], bx: w.b[0], bz: w.b[1], l, halb: HALB[art][stufe], stufe, art, s0, lampe: 0, v });
      }
      for (const b of v.haeuser) { const r = PFLASTER[b.typ]; if (!r || b.ruine || (b.bau ?? 1) < 0.5 || st.length >= max) continue; const zeit = b.stufe || 0; st.push({ ax: b.x, az: b.z, bx: b.x, bz: b.z, l: 0, halb: r, stufe: zeit < 1 ? 0 : zeit < 2 ? 1 : zeit > 5 ? 4 : 2, art: 'platz', s0: 0, lampe: 0, v }); }
    }
    // T11 Zufälle: Landebahn aus Asphalt, Schotterbett der Bahn. Kein Weg für Wagen, aber Gras und Bäume weichen
    { const p = sim.zuf?.piste, g = sim.zuf?.gleis, v = sim.voelker[0]; if (p && v) { const c = Math.cos(p.r) * p.l / 2, s = Math.sin(p.r) * p.l / 2; st.push({ ax: p.x - c, az: p.z - s, bx: p.x + c, bz: p.z + s, l: p.l, halb: 1.15, stufe: 3, art: 'piste', s0: 0, lampe: 0, v }); } if (g && v) for (let i = 1; i < g.p.length && st.length < max; i++) { const [a, b] = [g.p[i - 1], g.p[i]]; st.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], l: Math.hypot(b[0] - a[0], b[1] - a[1]), halb: 0.36, stufe: 1, art: 'gleis', s0: 0, lampe: 0, v }); } }
    this._lampen(st, sim); this._baeume(sim, st);
    const R = this.raster; R.set(H); for (const s of st) { const k = Math.max(1, Math.ceil(s.l / 0.8)); for (let i = 0; i <= k; i++) stempel(R, s.ax + (s.bx - s.ax) * i / k, s.az + (s.bz - s.az) * i / k, s.halb + (s.art === 'piste' ? 1.8 : s.art === 'gleis' ? 0.5 : 0), 1.3); }
    // Nachschlagetafeln für den Shader
    const D = this.seg.image.data, Z = this.zelle.image.data.fill(-1), zahl = new Uint8Array(ZN * ZN), fern = new Float32Array(ZN * ZN * JE);
    const g = (a) => Math.max(0, Math.min(ZN - 1, Math.floor((a + 100) / 2)));
    for (let i = 0; i < st.length; i++) {
      const s = st[i], e0 = i * 8; D[e0] = s.ax; D[e0 + 1] = s.az; D[e0 + 2] = s.bx; D[e0 + 3] = s.bz; D[e0 + 4] = s.halb; D[e0 + 5] = s.stufe + (s.art === 'platz' ? 8 : 0); D[e0 + 6] = s.s0; D[e0 + 7] = s.lampe;
      const q0 = s.halb + (s.lampe ? 1.75 : 0.5), x0 = g(Math.min(s.ax, s.bx) - q0), x1 = g(Math.max(s.ax, s.bx) + q0), z0 = g(Math.min(s.az, s.bz) - q0), z1 = g(Math.max(s.az, s.bz) + q0);
      for (let q = z0; q <= z1; q++) for (let p = x0; p <= x1; p++) {
        const d = abstand(s, p * 2 - 99, q * 2 - 99) - s.halb; if (d > 1.42 + q0 - s.halb) continue; const c = q * ZN + p, o = (q * ZN * 3 + p * 3) * 4; let k = zahl[c];
        if (k >= JE) { k = 0; for (let e = 1; e < JE; e++) if (fern[c * JE + e] > fern[c * JE + k]) k = e; if (fern[c * JE + k] < d) continue; } else zahl[c]++;
        fern[c * JE + k] = d; Z[o + k] = i;
      }
    }
    this.seg.needsUpdate = this.zelle.needsUpdate = true; U.uWegAn.value = st.length ? 1 : 0;
  }
  // Laternen stehen abwechselnd links und rechts. Der Shader kennt dieselbe Regel und legt nachts ihre Lichtkreise auf den Weg
  _lampen(st, sim) {
    const l = this.lampen = [], max = GUETE.gras >= 1 ? 320 : GUETE.gras > 0.3 ? 170 : 70;
    for (const s of st) {
      if (!s.l || s.art === 'platz' || s.art === 'bruecke' || s.art === 'piste' || s.art === 'gleis') continue; const je = LAMPE_JE[s.art], zeit = s.v.stufe || 0; if (zeit < 3 && s.art === 'gasse') continue;
      for (let k = Math.ceil(s.s0 / je - 0.5); (k + 0.5) * je < s.s0 + s.l; k++) {
        const t = ((k + 0.5) * je - s.s0) / s.l, sei = k % 2 ? -1 : 1, nx = -(s.bz - s.az) / s.l, nz = (s.bx - s.ax) / s.l, q = (s.halb - 0.06) * sei, x = s.ax + (s.bx - s.ax) * t + nx * q, z = s.az + (s.bz - s.az) * t + nz * q;
        const h = this.vomHaus(x, z); if (h > 2.4 || l.length >= max || sim.welt.h(x, z) < 0.5) continue; s.lampe = je; if (h < 0.06 || amWeg(st, s, x, z, 0.75, 0)) continue; l.push({ x, z, rot: Math.atan2(-nx * sei, -nz * sei), zeit });
      }
    }
  }
  // Echte Bäume in Parks und an Alleen. Gezeichnet werden sie von der Insel zusammen mit dem Wald
  _baeume(sim, st) {
    const l = this.baeume = [];
    for (const v of sim.voelker) for (const b of v.haeuser) if (b.typ === 'park' && !b.ruine && (b.bau ?? 1) > 0.5) PARKBAUM.forEach(([d, a, g], i) => { const w = a + (b.id % 6), x = b.x + Math.cos(w) * d, z = b.z + Math.sin(w) * d; l.push({ x, z, art: (b.id + i) % 3, gr: g, dreh: w * 3 }); });
    for (const s of st) {
      if (l.length > 130) break; if (s.art !== 'strasse' || (s.v.stufe || 0) < 4 || !s.l) continue; const je = 3.6;
      for (let k = Math.ceil(s.s0 / je); k * je < s.s0 + s.l; k++) { const t = (k * je - s.s0) / s.l, sei = streu(k, s.v.id) < 0.5 ? -1 : 1, x = s.ax + (s.bx - s.ax) * t - (s.bz - s.az) / s.l * sei * (s.halb + 0.2), z = s.az + (s.bz - s.az) * t + (s.bx - s.ax) / s.l * sei * (s.halb + 0.2), h = this.vomHaus(x, z); if (h < 0.25 || h > 3 || amWeg(st, s, x, z, 1, 0.15)) continue; l.push({ x, z, art: k % 3, gr: 0.24 + streu(k, 3) * 0.1, dreh: k * 2.1 }); }
    }
  }
}
export const netz = new Netz();
// So hoch liegt die Fahrbahn einer Brücke. Dieselbe Formel benutzt die Simulation für die Füße der Leute
const brueckenHoehe = (welt, s) => Math.max(0.5, Math.min(welt.h(s.ax, s.az), welt.h(s.bx, s.bz))) + 0.25;

// ---------- Geländeshader ----------
export const WEGE_KOPF = /* glsl */`
uniform highp sampler2D uWegSeg, uWegZelle; uniform sampler2D uHof; uniform float uWegAn, uNacht, uStrom;
vec3 wegGlut = vec3(0.0);
// Farbe, Rauheit und Neigung der Wege über den Boden legen
void wegMalen(vec2 q, float fein, inout vec3 c, inout vec3 nt, inout float rauh){
  if (uWegAn < 0.5) return; ivec2 zi = ivec2(floor((q + 100.0) * 0.5)); if (zi.x < 0 || zi.y < 0 || zi.x >= ${ZN} || zi.y >= ${ZN}) return;
  float D = 1e3, best = 1e3, quer = 0.0, lang = 0.0, ende = 0.0, halb = 0.5, art = 0.0, kreuz = 0.0, licht = 0.0; vec2 ri = vec2(1.0, 0.0);
  vec4 i0 = texelFetch(uWegZelle, ivec2(zi.x * 3, zi.y), 0); if (i0.x < 0.0) return;
  for (int k = 0; k < ${JE}; k++) {
    if (k == 4 || k == 8) i0 = texelFetch(uWegZelle, ivec2(zi.x * 3 + k / 4, zi.y), 0); float n = i0[k % 4]; if (n < 0.0) break; int e = int(n + 0.5) * 2; vec4 a = texelFetch(uWegSeg, ivec2(e % ${SN}, e / ${SN}), 0), b = texelFetch(uWegSeg, ivec2((e + 1) % ${SN}, (e + 1) / ${SN}), 0);
    vec2 ab = a.zw - a.xy, p = q - a.xy; float l = length(ab); vec2 r = l > 0.01 ? ab / l : vec2(1.0, 0.0); float t = clamp(dot(p, r), 0.0, l), w = p.y * r.x - p.x * r.y, d = length(p - r * t) - b.x;
    if (b.w > 0.0) { float s = b.z + t, kn = floor(s / b.w), sei = mod(kn, 2.0) > 0.5 ? -1.0 : 1.0; vec2 m = vec2(s - (kn + 0.5) * b.w, w - sei * (b.x - 0.06)); float li = max(0.0, 1.0 - dot(m, m) / 3.0); licht = max(licht, li * li * li); }
    float wert = d < 0.0 ? -10.0 - mod(b.y, 8.0) * 2.0 + abs(w) + (b.y > 7.5 ? 1.5 : 0.0) : d;
    float quer2 = abs(r.x * ri.y - r.y * ri.x); if (d < -0.12 && D < -0.12 && quer2 > 0.35) kreuz = 1.0;
    if (quer2 > 0.3 && l > 0.01 && D < 1.0) { float h = clamp(0.5 + (D - d) / 1.1, 0.0, 1.0); D = mix(D, d, h) - 0.55 * h * (1.0 - h); } else D = min(D, d); if (wert < best) { best = wert; quer = w; lang = b.z + t; ende = step(t + 0.001, 0.02) + step(l - 0.02, t); halb = b.x; art = b.y; ri = r; }
  }
  bool platz = art > 7.5; float st = platz ? art - 8.0 : art; if (platz) { quer = q.x * 0.8 + q.y * 0.6; lang = q.x * 0.6 - q.y * 0.8; ri = vec2(0.6, -0.8); kreuz = 1.0; }
  float gr = n2(q * 5.5), rand = st < 0.5 ? 0.30 : st < 1.5 ? 0.2 : st < 2.5 ? 0.07 : 0.025, w = smoothstep(rand, -rand, D + (gr - 0.5) * rand * 2.2 + (fein - 0.5) * rand);
  float pool = licht * uNacht * uStrom; if (w < 0.004 && pool < 0.01) return; vec3 f, nw = vec3(0.0); float r = 0.95, aus = fwidth(q.x) + fwidth(q.y); vec2 uv;
  if (st < 0.5) { uv = q / 2.4; f = foto(uBodenF, uv, 2.0).rgb * vec3(1.26, 1.06, 0.82) * 1.3; float spur = smoothstep(0.10, 0.02, abs(abs(quer) - 0.17)); f *= 1.0 - 0.22 * spur; w *= platz ? 1.0 : 1.0 - 0.55 * smoothstep(0.10, 0.0, abs(quer)) * step(0.45, gr); nw = foto(uBodenN, uv, 2.0).xyz * 2.0 - 1.0; nw = vec3(nw.x, 0.0, nw.y); }
  else if (st < 1.5) { uv = q / 1.3; f = foto(uBodenF, uv, 0.0).rgb; float kies = n2(q * 24.0) * 0.6 + n2(q * 47.0) * 0.4; f = mix(vec3(dot(f, vec3(0.34))), f, 0.45) * (0.55 + 0.75 * kies) * vec3(1.26, 1.08, 0.86); f *= 1.0 - 0.16 * smoothstep(0.12, 0.02, abs(abs(quer) - 0.22)); nw = vec3(n2(q * 24.0 + 3.0) - 0.5, 0.0, n2(q * 24.0 + 9.0) - 0.5) * 1.1; }
  else if (st < 2.5) { vec2 k = vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6); k += (vec2(n2(q * 1.3), n2(q * 1.3 + 7.0)) - 0.5) * 0.12; k /= vec2(0.125, 0.092); k.x += floor(k.y) * 0.5 + sin(floor(k.y) * 1.7) * 0.2; vec2 id = floor(k), o = fract(k) - 0.5; ri = vec2(0.8, 0.6); float h = h21(id), fu = max(abs(o.x), abs(o.y)), fern = smoothstep(0.16, 0.05, aus);
    f = mix(vec3(0.155, 0.135, 0.112), vec3(0.30, 0.262, 0.215), h) * (0.65 + 1.6 * textureLod(uBodenF, vec3(q / 0.9, 3.0), 2.0).g) * (0.85 + 0.3 * fein); f *= mix(0.80, 1.0 - 0.62 * smoothstep(0.38, 0.5, fu), fern); f = mix(f, vec3(0.10, 0.13, 0.05), smoothstep(0.40, 0.5, fu) * smoothstep(0.5, 0.75, gr) * 0.6 * fern); vec2 nn = o * abs(o) * 2.6 * fern; nw = vec3(ri.x * nn.x - ri.y * nn.y, 0.0, ri.y * nn.x + ri.x * nn.y); r = 0.78; }
  else { float steig = D + (halb > 0.65 ? 0.22 : 0.09), fahr = smoothstep(0.012, -0.012, steig); if (platz) fahr = 0.0;
    vec2 k = vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6) / 0.2; float pl = max(abs(fract(k.x) - 0.5), abs(fract(k.y) - 0.5)), hp = h21(floor(k)), fern = smoothstep(0.12, 0.04, aus);
    vec3 gehweg = (st > 3.5 ? vec3(0.52, 0.56, 0.58) : vec3(0.34, 0.33, 0.31)) * (0.88 + 0.16 * hp) * (0.85 + 0.3 * fein) * (1.0 - 0.45 * smoothstep(0.45, 0.5, pl) * fern), bahn; r = 0.8;
    if (st > 3.5) { bahn = vec3(0.035, 0.045, 0.055) * (0.9 + 0.3 * fein); r = mix(0.6, 0.45, fahr); float li = platz ? smoothstep(0.03, 0.01, abs(D + 0.08)) : smoothstep(0.035, 0.012, abs(steig + 0.06)), lauf = 0.55 + 0.45 * smoothstep(0.7, 1.0, sin(lang * 1.6 - uZeit * 3.2)); wegGlut += vec3(0.20, 0.85, 1.0) * li * lauf * (platz ? 1.0 : 1.0 - kreuz) * w * (0.25 + 1.1 * uNacht); }
    else { bahn = vec3(0.050, 0.051, 0.054) * (0.72 + 0.4 * fein + 0.35 * n2(q * 70.0)); bahn *= 1.0 + 0.25 * smoothstep(0.09, 0.03, abs(abs(quer) - 0.28)); bahn = mix(bahn, vec3(0.030), smoothstep(0.62, 0.68, n2(q * 0.9 + 4.0)) * 0.5); r = mix(0.8, 0.9, fahr);
      float strich = smoothstep(0.022, 0.014, abs(quer)) * step(fract(lang / 0.9), 0.55) * (1.0 - kreuz) * (1.0 - min(1.0, ende)) * step(0.65, halb); bahn = mix(bahn, vec3(0.62, 0.61, 0.56) * (0.7 + 0.4 * gr), strich * 0.85); }
    f = mix(gehweg, bahn, fahr); f *= 1.0 - 0.5 * smoothstep(0.03, 0.0, abs(steig + 0.012)) * (platz ? 0.0 : 1.0); }
  c = mix(c, f, w); nt = mix(nt, nw, w); rauh = mix(rauh, r, w); wegGlut += (c * 0.8 + 0.015) * (st > 3.5 ? vec3(0.62, 0.82, 1.0) : vec3(1.0, 0.62, 0.30)) * pool * 2.1;
}`;

// ---------- Formen: Laternen, Mauern, Brücken, Fahrzeuge ----------
const EISEN = '#2c2f31', HOLZ = '#5a4029';
const LAMPEN = [
  () => [rohr(0.018, 0.026, 0.62, HOLZ, { m: M.holz, fest: true }, 6), kegel(0.05, 0.09, '#4a3322', { y: 0.58, rx: Math.PI, m: M.holz }, 8), kugel(0.045, '#ff8a30', { y: 0.7, s: [0.8, 1.6, 0.8], licht: 1.9, fest: true }, 1)],
  () => [rohr(0.02, 0.03, 0.95, EISEN, { m: M.metall, fest: true }, 6), kasten(0.02, 0.02, 0.2, EISEN, { y: 0.92, z: 0.1, m: M.metall }), kasten(0.085, 0.12, 0.085, '#ffc46b', { y: 0.78, z: 0.18, licht: 1.5, fest: true }), kegel(0.08, 0.06, EISEN, { y: 0.9, z: 0.18, ry: 0.78, m: M.metall }, 4)],
  () => [rohr(0.016, 0.022, 0.95, '#23382f', { y: 0.1, m: M.metall, fest: true }, 8), rohr(0.035, 0.05, 0.12, '#23382f', { m: M.metall }, 10), kasten(0.18, 0.014, 0.014, '#23382f', { y: 0.95, m: M.metall }), rohr(0.065, 0.04, 0.13, '#ffd58a', { y: 1.04, licht: 1.5, fest: true }, 6), kegel(0.08, 0.07, '#23382f', { y: 1.17, m: M.metall }, 6)],
  () => [rohr(0.014, 0.025, 1.35, '#8d9498', { m: M.metall, fest: true }, 8), kasten(0.022, 0.018, 0.4, '#8d9498', { y: 1.33, z: 0.18, rx: -0.12, m: M.metall, fest: true }), kasten(0.07, 0.025, 0.18, '#fff0d0', { y: 1.35, z: 0.36, licht: 1.8, fest: true })],
  () => [rohr(0.014, 0.03, 0.95, '#eef2f1', { m: M.metall, fest: true }, 8), teil(new THREE.TorusGeometry(0.16, 0.014, 6, n(12, 6), Math.PI), '#eef2f1', { y: 0.94, z: 0.16, ry: Math.PI / 2, m: M.metall, fest: true }), kugel(0.045, '#d8f6ff', { y: 0.92, z: 0.32, licht: 2.0, fest: true }, 1)],
];
const lampenform = (zeit) => (zeit < 3 ? 0 : zeit < 4 ? 1 : zeit < 5 ? 2 : zeit < 6 ? 3 : 4);
const MTON = ['#8a6a45', '#8a6a45', '#cbb48a', '#b0a48e'];
const MAUER = {
  // Mauerstück von einem Meter Länge entlang x, außen ist +z
  stueck: (t) => (t < 2 ? reihe(8, (i) => [rohr(0.06, 0.065, 1.15 + (i % 3) * 0.07, MTON[0], { x: -0.4375 + i * 0.125, y: -0.4, m: M.holz, fest: true }, 6), kegel(0.06, 0.1, MTON[0], { x: -0.4375 + i * 0.125, y: 0.75 + (i % 3) * 0.07, m: M.holz }, 6)])
    : [kasten(1.02, 1.95, 0.26, MTON[t], { y: -0.75, m: M.burg }), kasten(1.02, 0.5, 0.36, MTON[t], { y: -0.45, m: M.stein }), kasten(1.02, 0.06, 0.4, MTON[t], { y: 1.16, m: M.stein, z: -0.05 }), [0, 1, 2].map((i) => kasten(0.2, 0.2, 0.1, MTON[t], { x: -0.34 + i * 0.34, y: 1.2, z: 0.1, m: M.burg, fest: true }))]),
  turm: (t) => (t < 2 ? [[-0.25, 0.25].map((x) => [-0.25, 0.25].map((z) => rohr(0.05, 0.06, 2.1, MTON[0], { x, z, y: -0.4, m: M.holz, fest: true }, 6))), kasten(0.7, 0.06, 0.7, MTON[0], { y: 1.15, m: M.holz }), [0, 1, 2, 3].map((q) => setz(0, 1.2, 0, q * Math.PI / 2, kasten(0.7, 0.22, 0.04, MTON[0], { z: 0.33, m: M.holz }))), kegel(0.6, 0.45, '#9c7f48', { y: 1.65, m: M.stroh, ry: 0.78 }, 4)]
    : t < 3 ? [kasten(0.78, 2.7, 0.78, MTON[t], { y: -0.8, m: M.burg }), kasten(0.88, 0.07, 0.88, '#e0d0a8', { y: 1.86, m: M.putz }), zinnen(0.84, 0.84, 1.92, MTON[t]), [0, 1, 2, 3].map((q) => setz(0, 0, 0, q * Math.PI / 2, kasten(0.08, 0.3, 0.05, '#17110c', { y: 1.25, z: 0.385, fest: true })))]
    : [rohr(0.46, 0.52, 2.8, MTON[t], { y: -0.8, m: M.burg }, 16), rohr(0.56, 0.47, 0.18, MTON[t], { y: 1.95, m: M.burg }, 16), reihe(9, (i, a) => kasten(0.2, 0.2, 0.1, MTON[t], { x: Math.sin(a) * 0.51, z: Math.cos(a) * 0.51, y: 2.12, ry: a, m: M.burg, fest: true })), kegel(0.52, 0.85, '#56606b', { y: 2.2, m: M.dach }, 16), [0, 1, 2].map((q) => setz(0, 0, 0, q * 2.1, kasten(0.07, 0.3, 0.05, '#17110c', { y: 1.2, z: 0.49, fest: true })))]),
  // Tor: zwei Türme und ein Bogen, Durchgang entlang z
  tor: (t) => (t < 2 ? [[-0.8, 0.8].map((x) => rohr(0.09, 0.1, 2.2, MTON[0], { x, y: -0.4, m: M.holz, fest: true }, 8)), kasten(2.1, 0.14, 0.16, MTON[0], { y: 1.5, m: M.holz }), kasten(1.5, 0.3, 0.06, W, { y: 1.18, ton: 0.8, m: M.holz }), [-0.8, 0.8].map((x) => kugel(0.12, '#e2d9c4', { x, y: 1.88 }, 1))]
    : [[-0.98, 0.98].map((x) => [kasten(0.56, 3.0, 0.8, MTON[t], { x, y: -0.8, m: M.burg }), kasten(0.62, 0.06, 0.86, '#cdc2ac', { x, y: 2.16, m: M.stein }), setz(x, 2.2, 0, 0, zinnen(0.6, 0.84, 0, MTON[t])), kasten(0.07, 0.3, 0.05, '#17110c', { x, y: 1.3, z: 0.41, fest: true })]), kasten(1.5, 0.62, 0.6, MTON[t], { y: 1.28, m: M.burg }), zinnen(1.5, 0.6, 1.9, MTON[t]), teil(new THREE.TorusGeometry(0.62, 0.09, 5, n(16, 8), Math.PI), '#cdc2ac', { y: 0.68, z: 0.31, m: M.stein }), reihe(5, (i) => kasten(0.03, 0.42, 0.03, EISEN, { x: -0.5 + i * 0.25, y: 1.0, m: M.metall })), [-1, 1].map((v) => [kasten(0.16, 0.6, 0.02, W, { x: v * 0.98, y: 1.15, z: 0.43, ton: 0.9, m: M.stoff, weht: 1, fest: true }), leuchtpunkt(v * 0.62, 0.95, 0.46, '#ff9a40', 0.05, 1.8)]), fahne(-0.98, 2.2, 0, 0.8), fahne(0.98, 2.2, 0, 0.8)]),
  // Bruchstelle, wo die Mauer abgetragen wurde
  bruch: (t) => [kasten(0.5, 1.1, 0.26, MTON[t], { x: -0.28, y: -0.75, m: M.burg, rz: 0.04 }), kasten(0.4, 0.85, 0.26, MTON[t], { x: 0.28, y: -0.7, m: M.burg }), reihe(5, (i) => kasten(0.18, 0.13, 0.14, MTON[t], { x: -0.4 + i * 0.2, z: 0.25 * (i % 2 ? 1 : -1), y: 0, ry: i, m: M.burg }))],
};
// Brückenfeld von einem Meter Länge entlang z, Fahrbahn bei y = 0
const BRUECKE = [
  () => [reihe(6, (i) => kasten(1.12, 0.06, 0.145, '#7d603f', { y: -0.065, z: -0.416 + i * 0.1666, m: M.holz, fest: true })), [-0.5, 0.5].map((x) => [kasten(0.07, 0.1, 1.02, HOLZ, { x, y: -0.17, m: M.holz, fest: true }), rohr(0.045, 0.055, 2.6, HOLZ, { x, y: -2.6, m: M.holz, fest: true }, 7), kasten(0.04, 0.42, 0.04, HOLZ, { x, m: M.holz }), kasten(0.035, 0.035, 1.02, HOLZ, { x, y: 0.38, m: M.holz, fest: true })])],
  () => [kasten(1.6, 0.2, 1.02, '#b0a48e', { y: -0.215, m: M.burg }), [-0.76, 0.76].map((x) => [kasten(0.12, 0.3, 1.02, '#b8ab94', { x, y: -0.02, m: M.burg, fest: true }), kasten(0.16, 0.05, 1.02, '#cdc2ac', { x, y: 0.28, m: M.stein })]), kasten(1.5, 2.4, 0.34, '#a39783', { y: -2.6, m: M.burg }), [-0.5, 0.5].map((z) => kasten(1.5, 0.25, 0.34, '#a39783', { y: -0.44, z: z * 0.7, m: M.burg }))],
  () => [kasten(1.7, 0.12, 1.02, '#9a9d9c', { y: -0.125, m: M.putz, fest: true }), kasten(1.16, 0.012, 1.02, '#3a3b3d', { y: -0.005, m: M.asphalt, fest: true }), kasten(0.03, 0.014, 0.5, '#d8d6cc', { y: -0.002 }), [-0.82, 0.82].map((x) => [kasten(0.03, 0.02, 1.02, '#b54a34', { x, y: 0.34, m: M.metall, fest: true }), [-0.4, 0, 0.4].map((z) => kasten(0.025, 0.34, 0.025, '#b54a34', { x, z, m: M.metall })), kasten(0.1, 0.35, 1.02, '#7d4636', { x, y: -0.4, m: M.metall, fest: true })]), kasten(0.5, 2.4, 0.2, '#9a9d9c', { y: -2.6, m: M.putz })],
  () => [kasten(1.7, 0.1, 1.02, '#aab3b6', { y: -0.105, m: M.putz, fest: true }), kasten(1.16, 0.012, 1.02, '#2a3036', { y: -0.005, m: M.asphalt, fest: true }), [-0.83, 0.83].map((x) => [kasten(0.03, 0.03, 1.02, CYAN, { x, y: 0.0, licht: 1.3, fest: true }), kasten(0.015, 0.26, 1.02, '#bfe0e8', { x, y: 0.02, m: M.glas, licht: 0.2, fest: true })]), rohr(0.1, 0.18, 2.4, '#e6ecec', { y: -2.5, m: M.metall }, 12)],
];
const karren = (f = '#8a6a45') => [kasten(0.34, 0.16, 0.5, f, { y: 0.17, m: M.holz, fest: true }), rad(-0.2, 0, 0.15), rad(0.2, 0, 0.15), [-0.13, 0.13].map((x) => kasten(0.025, 0.025, 0.5, HOLZ, { x, y: 0.2, z: 0.45, m: M.holz }))];
const raeder = (paare, x, r) => paare.map((z) => [-x, x].map((q) => teil(new THREE.CylinderGeometry(r, r, 0.06, n(12, 8)), '#15161a', { x: q, y: r, z, rz: Math.PI / 2 })));
// Fahrtrichtung +z. ab/bis: Zeitstufen, tempo in Metern je Sekunde, schwebt: Höhe über der Bahn. Gezeigt wird nie eine Person, die es nicht gibt:
// zieht = Abstand zur Hand eines echten Menschen. Solche Karren bewegt nur, wer wirklich lebt, sonst stehen sie am Weg. Fuhrwerke und Kutschen haben ein Verdeck
export const FAHRZEUGE = [
  { name: 'handkarren', ab: 0, bis: 3, tempo: 0.42, bau: () => [karren(), sack(0, 0.02, 0.28), krug(0.08, -0.16, 0.3, 0.8)], zieht: 0.68 },
  { name: 'schlitten', ab: 0, bis: 1, tempo: 0.36, bau: () => [[-0.14, 0.14].map((x) => kasten(0.03, 0.03, 0.85, HOLZ, { x, y: 0.1, rx: -0.22, m: M.holz, fest: true })), kasten(0.3, 0.12, 0.35, '#8a6a45', { y: 0.06, z: -0.22, m: M.holz }), sack(0, -0.2, 0.14)], zieht: 0.56 },
  { name: 'ochsenkarren', ab: 1, bis: 3, tempo: 0.38, bau: () => [setz(0, 0, -0.35, 0, karren('#7a5c3c'), [-1, 1].map((v) => fass(v * 0.07, 0, 0.3, 0.9))), pferd(0, 0.4, '#7d6248', 0, 1)], zieht: 1.12 },
  { name: 'planwagen', ab: 2, bis: 3, tempo: 0.55, bau: () => [setz(0, 0, -0.3, 0, kasten(0.4, 0.14, 0.75, '#7a5c3c', { y: 0.2, m: M.holz, fest: true }), [-0.25, 0.25].map((z) => [rad(-0.23, z, 0.15), rad(0.23, z, 0.15)]), teil(new THREE.CylinderGeometry(0.23, 0.23, 0.72, n(14, 7), 1, false, -Math.PI / 2, Math.PI), '#e6dcc2', { rx: -Math.PI / 2, y: 0.36, s: [1, 1, 1.2], m: M.stoff, fest: true })), pferd(0, 0.55, '#5f4530', 0, 1)] },
  { name: 'kutsche', ab: 3, bis: 4, tempo: 0.85, bau: () => [setz(0, 0, -0.3, 0, kasten(0.36, 0.34, 0.42, W, { y: 0.2, ton: 0.75, m: M.glatt, fest: true }), kasten(0.4, 0.04, 0.48, '#1d1f21', { y: 0.54 }), kasten(0.37, 0.14, 0.2, '#ffd08a', { y: 0.34, m: M.glas, licht: 0.8 }), rad(-0.22, -0.2, 0.17), rad(0.22, -0.2, 0.17), rad(-0.22, 0.25, 0.13), rad(0.22, 0.25, 0.13), kasten(0.3, 0.1, 0.16, HOLZ, { y: 0.26, z: 0.3, m: M.holz }), teil(new THREE.CylinderGeometry(0.17, 0.17, 0.34, n(14, 7), 1, false, 0, Math.PI), '#1d1f21', { rz: Math.PI / 2, rx: -0.5, y: 0.42, z: 0.24, m: M.stoff, fest: true }), kasten(0.32, 0.2, 0.02, '#2a2320', { y: 0.36, z: 0.36, rx: -0.2, m: M.holz }), leuchtpunkt(0.21, 0.45, 0.2, '#ffd58a', 0.025, 1.6)), [-0.1, 0.1].map((x) => pferd(x, 0.5, x > 0 ? '#3b2a1e' : '#5f4530', 0, 0.95))] },
  { name: 'tram', ab: 4, bis: 4, tempo: 0.8, bau: () => [kasten(0.42, 0.2, 1.3, '#6d2a22', { y: 0.1, m: M.glatt, fest: true }), kasten(0.4, 0.22, 1.26, '#e9dfca', { y: 0.3, m: M.glatt, fest: true }), reihe(5, (i) => [-1, 1].map((v) => kasten(0.015, 0.15, 0.18, '#ffd08a', { x: v * 0.205, y: 0.33, z: -0.46 + i * 0.23, m: M.glas, licht: 1, fest: true }))), kasten(0.46, 0.05, 1.4, '#33423a', { y: 0.52, fest: true }), kasten(0.02, 0.28, 0.02, EISEN, { y: 0.56, rx: 0.4, m: M.metall }), leuchtpunkt(0, 0.2, 0.67, '#fff0c8', 0.035, 1.8)] },
  { name: 'oldtimer', ab: 4, bis: 4, tempo: 0.95, bau: () => [kasten(0.26, 0.12, 0.36, '#1d2a26', { y: 0.13, z: 0.2, m: M.glatt, fest: true }), kasten(0.32, 0.13, 0.36, '#1d2a26', { y: 0.12, z: -0.16, m: M.glatt, fest: true }), kasten(0.32, 0.03, 0.42, '#0f1110', { y: 0.46, z: -0.14, fest: true }), [-0.15, 0.15].map((x) => [0.04, -0.33].map((z) => kasten(0.015, 0.22, 0.015, '#0f1110', { x, z, y: 0.25 }))), [-0.17, 0.17].map((x) => [-0.22, 0.3].map((z) => rad(x, z, 0.1, 0.03, '#23201c'))), [-0.09, 0.09].map((x) => leuchtpunkt(x, 0.2, 0.4, '#ffe9b0', 0.03, 1.8))] },
  { name: 'auto', ab: 5, bis: 5, tempo: 1.9, bau: () => auto(W, 0.92) }, { name: 'auto2', ab: 5, bis: 5, tempo: 1.75, bau: () => auto('#d8dad7', 0.95) }, { name: 'auto3', ab: 5, bis: 5, tempo: 2.0, bau: () => auto('#2a3a55', 0.92) }, { name: 'lastwagen', ab: 5, bis: 5, tempo: 1.4, bau: () => lastwagen() },
  { name: 'bus', ab: 5, bis: 5, tempo: 1.3, bau: () => [kasten(0.4, 0.44, 1.25, W, { y: 0.08, ton: 0.75, m: M.glatt, fest: true }), kasten(0.41, 0.17, 1.18, '#ffd9a0', { y: 0.28, m: M.glas, licht: 0.9, fest: true }), kasten(0.34, 0.2, 0.02, '#0d1216', { y: 0.26, z: 0.63, m: M.metall }), kasten(0.38, 0.03, 1.2, '#eceae2', { y: 0.52 }), raeder([-0.4, 0.4], 0.18, 0.08), [-0.13, 0.13].map((x) => leuchtpunkt(x, 0.16, 0.63, '#fff3d0', 0.03, 1.8))] },
  ...[W, '#eef2f2', '#8fb8c4'].map((f, i) => ({ name: 'gleiter' + i, ab: 6, bis: 7, tempo: 2.4 + i * 0.3, schwebt: 0.16 + i * 0.05, bau: () => [teil(new THREE.SphereGeometry(0.2, n(16, 8), n(10, 6)), f, { y: 0.12, s: [0.85, 0.55, 2.0 + i * 0.25], ton: f === W ? 0.65 : 0, m: M.metall, fest: true }), teil(new THREE.SphereGeometry(0.14, n(14, 7), n(8, 5)), '#0f1c24', { y: 0.19, z: 0.05, s: [0.85, 0.6, 1.6], m: M.metall }), kasten(0.22, 0.012, 0.6, CYAN, { y: 0.0, licht: 1.2, fest: true }), [-0.07, 0.07].map((x) => [leuchtpunkt(x, 0.11, 0.36, '#e6fbff', 0.022, 1.9), leuchtpunkt(x, 0.13, -0.37, '#ff5a3a', 0.02, 1.4)])] })),
];
export const STADTFORMEN = { ...Object.fromEntries(LAMPEN.map((f, i) => ['lampe' + i, f])), ...Object.fromEntries(BRUECKE.map((f, i) => ['bruecke' + i, f])), ...Object.fromEntries(Object.entries(MAUER).flatMap(([k, f]) => [1, 2, 3].map((t) => [k + t, () => f(t)]))), ...Object.fromEntries(FAHRZEUGE.map((f) => [f.name, f.bau])) };
const VIEL = GUETE.gras >= 1 ? 46 : GUETE.gras > 0.3 ? 24 : 10;

export class Stadt {
  // fest: Stapel für alles, was steht, lose: Stapel für alles, was sich bewegt
  constructor(fest, lose) { this.fest = fest; this.lose = lose; this.teile = []; this.wagen = []; this.version = -1; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(1, 1, 1); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.c = new THREE.Color(); }
  _matrix(x, y, z, ry, sx = 1, sy = 1, sz = 1, rx = 0) { return this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, 0)), this.s.set(sx, sy, sz)); }
  // Nur nach einer Änderung an Wegen, Mauern oder Häusern
  aktualisiere(sim) {
    const erd = sim.welt.version || 0; if (this.version === netz.version && this.erd === erd) return; this.version = netz.version; this.erd = erd;
    // Was gleich geblieben ist, bleibt stehen: Nur Unterschiede fassen den Puffer an
    const alt = new Map(this.teile.map((t) => [t.k, t])), neu = [];
    const setze = (name, x, z, y, ry, sx = 1, sz = 1, v = null, weit, rx = 0) => {
      const k = `${name}|${Math.round(x * 100)}|${Math.round(z * 100)}|${Math.round(y * 100)}|${Math.round(ry * 50)}|${Math.round(sx * 50)}|${v ? v.id : ''}`, a = alt.get(k); if (a) { alt.delete(k); neu.push(a); return; }
      const st = this.fest.stelle(this.fest.form(name, STADTFORMEN[name]), this._matrix(x, y + kruemmung(x, z), z, ry, sx, 1, sz, rx), this.c.setHSL(v?.farbe ?? 0.1, 0.6, 0.5), weit); st.k = k; neu.push(st);
    };
    const w = sim.welt;
    for (const l of netz.lampen) setze('lampe' + lampenform(l.zeit), l.x, l.z, w.h(l.x, l.z) - 0.03, l.rot, 1, 1, null, 95);
    for (const s of netz.stuecke) if (s.art === 'bruecke') {
      const name = 'bruecke' + (s.stufe < 1 ? 0 : s.stufe < 3 ? 1 : s.stufe < 4 ? 2 : 3), zahl = Math.max(1, Math.round(s.l)), y = brueckenHoehe(w, s), r = Math.atan2(s.bx - s.ax, s.bz - s.az); for (let k = 0; k < zahl; k++) { const t = (k + 0.5) / zahl; setze(name, s.ax + (s.bx - s.ax) * t, s.az + (s.bz - s.az) * t, y, r, 1, s.l / zahl); }
      // Auffahrten: schräge Felder dort, wo festes Land anschließt
      for (const [x, z, v] of [[s.ax, s.az, -1], [s.bx, s.bz, 1]]) { const h = w.h(x, z); if (h < 0.3 || netz.stuecke.some((o) => o !== s && o.art === 'bruecke' && Math.min(Math.hypot(o.ax - x, o.az - z), Math.hypot(o.bx - x, o.bz - z)) < 0.3)) continue; const dx = Math.sin(r) * v, dz = Math.cos(r) * v, h2 = w.h(x + dx, z + dz), fall = y - h2; setze(name, x + dx * 0.48, z + dz * 0.48, (y + h2) / 2 + 0.02, r, 1, Math.hypot(1, fall), null, undefined, Math.atan(fall) * v); }
    }
    for (const v of sim.voelker) for (const ma of v.mauern || []) this._mauer(setze, w, v, ma);
    for (const t of alt.values()) this.fest.weg(t); this.teile = neu; this._strecken();
  }
  _mauer(setze, w, v, ma) {
    const p = ma.punkte, N = p?.length || 0, t = Math.max(1, Math.min(3, ma.stufe ?? 2)), tore = new Set(ma.tore || []), weg = new Set(ma.luecken || []); if (N < 3) return; let ox = 0, oz = 0; for (const [x, z] of p) { ox += x / N; oz += z / N; }
    for (let i = 0; i < N; i++) {
      const a = p[i], b = p[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(l > 0.05)) continue; const vor = p[(i + N - 1) % N], ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
      // Außen liegt dort, wo die Mitte nicht ist
      const aussen = (nx, nz, x, z) => ((x - ox) * nx + (z - oz) * nz > 0 ? Math.atan2(nx, nz) : Math.atan2(-nx, -nz)), ry = aussen(-uz, ux, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      if (tore.has(i)) { const dx = b[0] - vor[0], dz = b[1] - vor[1], d = Math.hypot(dx, dz) || 1; setze('tor' + t, a[0], a[1], w.h(a[0], a[1]), aussen(-dz / d, dx / d, a[0], a[1]), 1, 1, v); }
      else if (!(weg.has(i) && weg.has((i + N - 1) % N))) setze('turm' + t, a[0], a[1], w.h(a[0], a[1]), ry, 1, 1, v);
      if (weg.has(i)) { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (i % 2 && netz.frei(x, z) > 0.4) setze('bruch' + t, x, z, w.h(x, z), ry, 1, 1, v, 110); continue; }
      const von = tore.has(i) ? 1.2 : 0.3, bis = l - (tore.has((i + 1) % N) ? 1.2 : 0.3), k = Math.max(1, Math.round(bis - von)), je = (bis - von) / k; if (bis - von < 0.2) continue;
      for (let e = 0; e < k; e++) { const s = von + (e + 0.5) * je, x = a[0] + ux * s, z = a[1] + uz * s, h = Math.min(w.h(x, z), (w.h(x - ux * 0.5, z - uz * 0.5) + w.h(x + ux * 0.5, z + uz * 0.5)) / 2); if (netz.stuecke.some((o) => o.l && Math.abs(o.ax - x) < 14 && Math.abs(o.az - z) < 14 && abstand(o, x, z) < o.halb * 0.7)) continue; setze('stueck' + t, x, z, h, ry, je, 1, v); }
    }
  }
  // Straßennetz als Graph: An jedem Knoten wählt ein Wagen, wohin es weitergeht
  _strecken() {
    const kn = this.knoten = new Map(), key = (x, z) => `${Math.round(x * 3)},${Math.round(z * 3)}`; this.bahnen = netz.stuecke.filter((s) => s.l > 0.3 && (s.stufe > 0 || s.art === 'strasse') && s.art !== 'platz' && s.art !== 'piste' && s.art !== 'gleis');
    this.bahnen.forEach((s) => { s.ka = key(s.ax, s.az); s.kb = key(s.bx, s.bz); for (const k of [s.ka, s.kb]) { if (!kn.has(k)) kn.set(k, []); kn.get(k).push(s); } });
    const da = new Map(this.bahnen.map((s) => [s.ka + '>' + s.kb, s])), ziel = this.bahnen.length < 6 ? 0 : Math.min(VIEL, Math.floor(this.bahnen.length / 4));
    // Die Stücke sind nach jedem Umbau neu: Wagen wechseln auf ihr gleich gelegenes Stück, sonst fahren sie ab
    this.wagen = this.wagen.filter((g) => { const s = da.get(g.s.ka + '>' + g.s.kb), z = s?.v.stufe || 0; if (!s || z < g.f.ab || z > g.f.bis) { this._frei(g); this.lose.weg(g.st); return false; } g.s = s; return true; });
    while (this.wagen.length > ziel) { const g = this.wagen.pop(); this._frei(g); this.lose.weg(g.st); }
    for (let i = 0; this.wagen.length < ziel && i < 90; i++) { const s = this.bahnen[Math.floor(Math.random() * this.bahnen.length)], z = s.v.stufe || 0, wahl = FAHRZEUGE.filter((f) => z >= f.ab && z <= f.bis); if (!wahl.length || (s.art === 'gasse' && Math.random() < 0.6)) continue; const f = wahl[Math.floor(Math.random() * wahl.length)], st = this.lose.stelle(this.lose.form(f.name, f.bau), this._matrix(s.ax, -50, s.az, 0), this.c.setHSL((s.v.farbe ?? 0.1) + (Math.random() - 0.5) * 0.25, 0.6, 0.5), 150); this.wagen.push({ s, f, st, farbe: this.c.clone(), t: Math.random() * s.l, vor: Math.random() < 0.5 ? 1 : -1, r: null, eile: 0.85 + Math.random() * 0.3, seit: Math.random(), steht: false }); }
  }
  _frei(g) { if (g.wer) { if (g.wer.mensch) g.wer.mensch.zieht = false; g.wer = null; } }
  // Handkarren, Schlitten, Ochsenkarren: Wer gerade vorbeigeht und Hände frei hat, nimmt den Karren ein Stück mit und lässt ihn stehen, wo er ankommt
  _gezogen(g, dt, w) {
    const f = g.f.zieht; if (g.r === null) { const s = g.s, a = g.t / s.l, rx = (s.bx - s.ax) / s.l, rz = (s.bz - s.az) / s.l; g.r = Math.atan2(rx, rz) + (g.eile - 1) * 1.4; g.x = s.ax + (s.bx - s.ax) * a - rz * (s.halb + 0.12); g.z = s.az + (s.bz - s.az) * a + rx * (s.halb + 0.12); }
    const gut = (st) => st.mensch?.erwachsen && !st.ort.innen && !st.mensch.tu.g.length && w.h(st.ort.x, st.ort.z) > U.uMeer.value + 0.2; let q = g.wer;
    if (q) { const d = Math.hypot(q.ort.x - g.x, q.ort.z - g.z); if (!gut(q) || d > 4 || this.leute.get(g.id) !== q || (g.seit += dt) > 45 * g.eile && q.g < 0.05) { this._frei(g); q = null; g.seit = 0; } }
    else if ((g.seit += dt) > 1.2) { g.seit = g.eile - 0.85; let bd = 1.7 * 1.7; if (this.leute) for (const [id, st] of this.leute) { if (!st.mensch || st.mensch.zieht || st.g < 0.15 || !gut(st)) continue; const dx = st.ort.x - g.x, dz = st.ort.z - g.z, d = dx * dx + dz * dz; if (d < bd) { bd = d; q = st; g.id = id; } } if (q) { g.wer = q; q.mensch.zieht = true; g.seit = 0; } }
    const alt = g.x + g.z; if (q && dt) { const hx = q.ort.x, hz = q.ort.z, d = Math.hypot(hx - g.x, hz - g.z) || 1e-3, nah = Math.min(1, dt * 2.5), l = d > f ? (d - f) * (d > f * 1.6 ? nah : 1) : 0; g.x += (hx - g.x) / d * l; g.z += (hz - g.z) / d * l; const r = Math.atan2(hx - g.x, hz - g.z); if (d > f * 0.6) g.r += Math.atan2(Math.sin(r - g.r), Math.cos(r - g.r)) * Math.min(1, dt * 5); }
    const steht = Math.abs(g.x + g.z - alt) < 1e-5; if (steht) g.ruht = (g.ruht || 0) + dt; else g.ruht = 0; const still = g.ruht > 0.25 || !q; if (still !== g.steht) { g.steht = still; this.lose.faerbe(g.st, g.farbe, still ? 0.5 : 1); }
    const sx = Math.sin(g.r) * 0.35, sz = Math.cos(g.r) * 0.35, h1 = w.h(g.x + sx, g.z + sz), h0 = w.h(g.x - sx, g.z - sz); this.lose.setze(g.st, this._matrix(g.x, (h0 + h1) / 2 + kruemmung(g.x, g.z) + 0.02, g.z, g.r, 1, 1, 1, -Math.atan2(h1 - h0, 0.7)));
  }
  bild(dt, sim) {
    const w = sim.welt, hell = U.uNacht.value * U.uStrom.value; if (hell > 0.1) for (const l of netz.lampen) { l.y ??= w.h(l.x, l.z) + kruemmung(l.x, l.z) + 0.95; schein.licht(l.x, l.y, l.z, 3.2, hell * 1.8, 'laterne'); }
    for (const g of this.wagen) {
      if (g.f.zieht) { this._gezogen(g, dt, w); continue; }
      g.t += dt * g.f.tempo * g.eile; let s = g.s;
      if (g.t >= s.l) { const k = g.vor > 0 ? s.kb : s.ka, rx = (s.bx - s.ax) / s.l * g.vor, rz = (s.bz - s.az) / s.l * g.vor, gut = (this.knoten.get(k) || []).filter((o) => o !== s && ((o.bx - o.ax) * rx + (o.bz - o.az) * rz) / o.l * (o.ka === k ? 1 : -1) > -0.3), o = gut.length ? gut[Math.floor(Math.random() * gut.length)] : null; g.t -= s.l; if (o) { g.s = s = o; g.vor = o.ka === k ? 1 : -1; } else g.vor = -g.vor; g.t = Math.min(g.t, s.l); }
      const a = g.vor > 0 ? g.t / s.l : 1 - g.t / s.l, rx = (s.bx - s.ax) / s.l * g.vor, rz = (s.bz - s.az) / s.l * g.vor, spur = s.halb * (s.stufe > 2 && s.halb > 0.65 ? 0.36 : 0.22), x = s.ax + (s.bx - s.ax) * a - rz * spur, z = s.az + (s.bz - s.az) * a + rx * spur, r = Math.atan2(rx, rz);
      // weich um die Ecke
      if (g.r === null || Math.hypot(x - g.x, z - g.z) > 2) { g.r = r; g.x = x; g.z = z; } g.r += Math.atan2(Math.sin(r - g.r), Math.cos(r - g.r)) * Math.min(1, dt * 6); const zug = Math.min(1, dt * 9); g.x += (x - g.x) * zug; g.z += (z - g.z) * zug;
      const sx = Math.sin(g.r) * 0.35, sz = Math.cos(g.r) * 0.35, auf = s.art === 'bruecke' ? brueckenHoehe(w, s) : null, h1 = auf ?? w.h(g.x + sx, g.z + sz), h0 = auf ?? w.h(g.x - sx, g.z - sz);
      this.lose.setze(g.st, this._matrix(g.x, (h0 + h1) / 2 + kruemmung(g.x, g.z) + 0.02 + (g.f.schwebt ? g.f.schwebt + Math.sin(U.uZeit.value * 2 + g.eile * 40) * 0.02 : 0), g.z, g.r, 1, 1, 1, -Math.atan2(h1 - h0, 0.7)));
    }
  }
}
