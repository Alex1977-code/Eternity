// Niemand geht durch einen anderen hindurch. Die Simulation kennt nur Punkte und lässt zwei Menschen auf derselben Stelle zu; hier bekommt jeder im Bild den Platz, den sein Körper braucht.
// In jedem Bild zwei Schritte: Erst vorausschauen (wer mit wem in der nächsten Sekunde zusammenträfe, geht rechtzeitig ein Stück zur Seite, entgegenkommend jeder nach rechts),
// dann nachsehen (wer sich trotzdem berührt, rückt auseinander). Verschoben wird nur das Bild: Die Simulation merkt nichts davon, der Lauf der Welt bleibt derselbe.
const { min, max, floor, exp, sqrt } = Math, hypot = (x, z) => sqrt(x * x + z * z);      // Math.hypot ist um ein Vielfaches langsamer
export const LEIB = 0.32;      // halber Platz eines Menschen, in Figurenmaß k (figuren.js): Schultern, schwingende Arme und Rock
const VOR = 1.1, SICHT = 2.2, ZELLE = 1.1, RUNDEN = 4, FAECHER = 1024, fach = (i, j) => (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & FAECHER - 1;
const platz = () => ({ M: null, id: 0, x: 0, z: 0, vx: 0, vz: 0, r: 0, w: 0, ox: 0, oz: 0, ax: 0, az: 0, mit: 0, hx: 0, hz: 0, k: 1, i: 0, j: 0, naechster: -1, frei: false });
const N = { x: 0, z: 0 };
export class Raum {
  constructor() { this.l = []; this.n = 0; this.g = new Int32Array(FAECHER); this.p = []; }
  leer() { this.n = 0; }
  _neu(id, x, z, vx, vz, r, w) { const o = this.l[this.n] ||= platz(); this.n++; o.M = null; o.id = id; o.x = x; o.z = z; o.vx = vx; o.vz = vz; o.r = r; o.w = w; o.ox = o.oz = o.ax = o.az = 0; o.mit = 0; o.hx = o.hz = 0; o.k = 1; o.frei = false; return o; }
  // Ein Mensch: M merkt sich ox, oz (Versatz im Bild), rx, rz (dessen Tempo) und bx, bz (letzter Ort in der Simulation). zx, zz: wohin er von sich aus versetzt sein will (Hand in Hand, Tanz).
  // w: wie bereitwillig er Platz macht. Wer geht, weicht dem, der steht; wer sitzt, kniet oder schläft, bleibt fast liegen
  // frisch: eben erst ins Bild gekommen (Tür, Schwenk, geladener Stand). Er nimmt seinen Platz sofort ein, auch in der Pause; die anderen rührt die Pause nicht an
  mensch(M, id, x, z, k, w, mit, dt, frisch = false) {
    let vx = 0, vz = 0; if (M.bx === undefined) M.rx = M.rz = 0; else if (dt > 0) { vx = (x - M.bx) / dt; vz = (z - M.bz) / dt; if (hypot(x - M.bx, z - M.bz) > 2) { vx = vz = 0; M.ox = M.oz = M.rx = M.rz = 0; } }      // versetzt, nicht gegangen
    M.bx = x; M.bz = z; const o = this._neu(id, x, z, vx, vz, LEIB * k, w); o.M = M; o.ox = M.ox; o.oz = M.oz; o.mit = mit; o.k = k; if (frisch) { o.frei = true; o.ox = M.zx || 0; o.oz = M.zz || 0; M.rx = M.rz = 0; } else if (!(dt > 0)) o.w = 0; return o;
  }
  // Was nicht ausweicht: ein Tier, ein Wagen oder jemand, den ein Zufall führt. hx, hz: halbe Länge des Leibs in Blickrichtung
  fest(id, x, z, vx, vz, r, hx = 0, hz = 0) { const o = this._neu(id, x, z, vx, vz, r, 0); o.hx = hx; o.hz = hz; return o; }
  // Von b (dem nächsten Punkt seines Leibs) nach a, in N. Zurück: Abstand
  _weg(a, b) {
    let dx = a.x + a.ox - b.x - b.ox, dz = a.z + a.oz - b.z - b.oz; if (b.hx || b.hz) { const l = b.hx * b.hx + b.hz * b.hz, t = max(-1, min(1, (dx * b.hx + dz * b.hz) / l)); dx -= b.hx * t; dz -= b.hz * t; }
    N.x = dx; N.z = dz; return hypot(dx, dz);
  }
  // Alle Paare im Umkreis, einmal je Bild gesucht: voraus rechnet gleich, wer sich berühren könnte, kommt auf die Liste
  _suche() {
    const l = this.l, g = this.g, n = this.n; let z = 0; g.fill(-1); for (let q = 0; q < n; q++) { const o = l[q]; o.i = floor((o.x + o.ox) / ZELLE); o.j = floor((o.z + o.oz) / ZELLE); const f = fach(o.i, o.j); o.naechster = g[f]; g[f] = q; }
    for (let q = 0; q < n; q++) {
      const a = l[q]; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let p = g[fach(a.i + i, a.j + j)]; p > q; p = l[p].naechster) {      // im Fach stehen die Späteren vorn
        const b = l[p]; if (b.i !== a.i + i || b.j !== a.j + j || !a.w && !b.w) continue; const u = a.w ? a : b, v = a.w ? b : a, d = this._weg(u, v); this._voraus(u, v, d); if (d < u.r + v.r + 0.35) { this.p[z++] = u; this.p[z++] = v; }
      }
    } return z;
  }
  // Zwei, die auf derselben Bahn aufeinander zugehen, machen beide einen Schritt nach rechts
  _voraus(a, b, d) {
    if (a.mit === b.id || b.mit === a.id) return; const vx = a.vx - b.vx, vz = a.vz - b.vz, v2 = vx * vx + vz * vz; if (v2 < 0.01) return; if (d > SICHT * max(1, sqrt(a.k * 2)) + b.r) return;
    const dx = N.x, dz = N.z, t = -(dx * vx + dz * vz) / v2; if (t <= 0 || t > VOR) return; let mx = dx + vx * t, mz = dz + vz * t; const m = hypot(mx, mz), R = (a.r + b.r) * 1.2; if (m >= R) return;
    const v = sqrt(v2), nx = -vz / v, nz = vx / v, s = mx * nx + mz * nz; if (m < R * 0.35) { const u = s < -R * 0.12 ? -1 : 1; mx = nx * u; mz = nz * u; } else { mx /= m; mz /= m; }
    const u = (R - m) / max(t, 0.2), e = u / (a.w + b.w); a.ax += mx * e * a.w; a.az += mz * e * a.w; b.ax -= mx * e * b.w; b.az -= mz * e * b.w;
  }
  _trenne(a, b) {
    if (a.id === b.id) return;      // der eigene Karren: Den hält die Deichsel auf Abstand (stadt.js), schöbe er seinen Zieher, liefen beide davon
    const eng = a.mit === b.id || b.mit === a.id ? 0.5 : 1, R = (a.r + b.r) * eng; let d = this._weg(a, b); if (d >= R * 0.995) return;
    let nx, nz; if (d < R * 0.08) { const w = (a.id < b.id ? a.id : b.id) * 2.4, s = a.id < b.id ? 1 : -1; nx = Math.cos(w) * s; nz = Math.sin(w) * s; } else { nx = N.x / d; nz = N.z / d; }
    const e = (R - d) / (a.w + b.w); a.ox += nx * e * a.w; a.oz += nz * e * a.w; b.ox -= nx * e * b.w; b.oz -= nz * e * b.w;
  }
  // Aus der Wand heraus, wenn das Ausweichen hineingeführt hat
  _wand(o, K) {
    if (!o.ox && !o.oz) return; const x = o.x + o.ox, z = o.z + o.oz, k = K.bei(x, z); if (!k || K.bei(o.x, o.z)) return; const L = K.lage(k, x, z), pu = K.a[k] + 0.01 - Math.abs(L.u), pv = K.b[k] + 0.01 - Math.abs(L.v), c = K.c[k], s = K.s[k];
    if (pu < pv) { const q = L.u < 0 ? -pu : pu; o.ox += q * c; o.oz -= q * s; } else { const q = L.v < 0 ? -pv : pv; o.ox += q * s; o.oz += q * c; } if (K.bei(o.x + o.ox, o.z + o.oz)) { o.ox *= 0.5; o.oz *= 0.5; if (K.bei(o.x + o.ox, o.z + o.oz)) o.ox = o.oz = 0; }
  }
  // K: Karte der Häuser und Felsen (sim/wege.js) oder null. halt(x, z, ox, oz): false, wo dieser Versatz nicht hinführen darf (neben die Brücke)
  loese(dt, K = null, halt = null) {
    if (!this.n) return; const laeuft = dt > 0; let neue = false; const l = this.l, n = this.n, z = this._suche(), zug = 1 - exp(-dt * 9);
    for (let i = 0; i < n; i++) {
      const o = l[i], M = o.M; if (!M) continue; if (o.frei) { neue = true; continue; } if (!laeuft) continue; const v = hypot(o.vx, o.vz), f = o.k + 0.6 * v, a = hypot(o.ax, o.az), s = a > f ? f / a : 1; M.rx += (o.ax * s - M.rx) * zug; M.rz += (o.az * s - M.rz) * zug;
      const heim = 1 - exp(-dt * (M.eil || (a > 0 ? 0.3 : 1.6))); o.ox += M.rx * dt + ((M.zx || 0) - o.ox) * heim; o.oz += M.rz * dt + ((M.zz || 0) - o.oz) * heim;
    }
    if (!laeuft && !neue) return; for (let r = neue ? -8 : 0; r < RUNDEN; r++) { for (let q = 0; q < z; q += 2) this._trenne(this.p[q], this.p[q + 1]); if (K) for (let i = 0; i < n; i++) if (l[i].w) this._wand(l[i], K); }
    for (let i = 0; i < n; i++) {
      const o = l[i], M = o.M; if (!M || !o.w) continue; const weit = 0.9 * max(1, o.k * 2) + hypot(M.zx || 0, M.zz || 0); let q = hypot(o.ox, o.oz); if (q > weit) { o.ox *= weit / q; o.oz *= weit / q; }
      const dx = o.ox - M.ox, dz = o.oz - M.oz, t = (1.6 * max(1, o.k * 2) + hypot(o.vx, o.vz) * 0.9) * dt, d = hypot(dx, dz), u = d > t && !o.frei ? t / d : 1; let x = M.ox + dx * u, z = M.oz + dz * u;      // niemand springt zur Seite
      if (halt && (x || z) && !halt(o.x, o.z, x, z)) { x = M.ox; z = M.oz; if (o.frei) x = z = 0; else if ((x || z) && !halt(o.x, o.z, x, z)) { const h = hypot(x, z), e = max(0, 1 - t / h); x *= e; z *= e; } }      // bleibt, wo es noch geht, sonst zügig zurück
      M.ox = x; M.oz = z;
    }
  }
}
