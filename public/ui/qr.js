// Kleiner QR-Code nach ISO 18004: Version 3, Fehlerstufe L, bis 53 Zeichen. Reicht für die Adresse im Heimnetz.
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
const mal = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
export function fehlerschutz(daten, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const h = new Array(g.length + 1).fill(0); g.forEach((c, k) => { h[k] ^= c; h[k + 1] ^= mal(c, EXP[i]); }); g = h; }
  const r = [...daten, ...new Array(n).fill(0)]; for (let i = 0; i < daten.length; i++) { const f = r[i]; if (f) for (let k = 0; k < g.length; k++) r[i + k] ^= mal(g[k], f); }
  return r.slice(daten.length);
}
export function qr(text) {
  const N = 29, b = new TextEncoder().encode(text); if (b.length > 53) return null;
  const bits = [], schreib = (w, n) => { for (let i = n - 1; i >= 0; i--) bits.push((w >> i) & 1); };
  schreib(4, 4); schreib(b.length, 8); b.forEach((x) => schreib(x, 8)); for (let i = 0; i < 4 && bits.length < 440; i++) bits.push(0); while (bits.length % 8) bits.push(0);
  const d = []; for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; d.length < 55; i++) d.push(i % 2 ? 0x11 : 0xec);
  const strom = [...d, ...fehlerschutz(d, 15)].flatMap((x) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (x >> i) & 1));
  const m = Array.from({ length: N }, () => new Array(N).fill(null)), setz = (z, s, w) => { if (z >= 0 && s >= 0 && z < N && s < N) m[z][s] = w; };
  for (const [z, s] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const r = Math.max(Math.abs(i - 3), Math.abs(j - 3)); setz(z + i, s + j, r !== 2 && r < 4 ? 1 : 0); }
  for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) setz(22 + i, 22 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1 ? 1 : 0);
  for (let i = 8; i < N - 8; i++) { m[6][i] = m[i][6] = i % 2 ? 0 : 1; }
  // Formatangabe: Fehlerstufe L, Maske 0
  const F = [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0];
  for (let i = 0; i < 15; i++) { const w = F[i]; if (i < 6) m[8][i] = w; else if (i === 6) m[8][7] = w; else if (i === 7) m[8][8] = w; else if (i === 8) m[7][8] = w; else m[14 - i][8] = w; if (i < 7) m[N - 1 - i][8] = w; else m[8][N - 15 + i] = w; }
  m[N - 8][8] = 1;
  let k = 0; for (let s = N - 1, auf = true; s > 0; s -= 2, auf = !auf) { if (s === 6) s--; for (let i = 0; i < N; i++) { const z = auf ? N - 1 - i : i; for (const t of [s, s - 1]) if (m[z][t] === null) { const w = strom[k++] || 0; m[z][t] = w ^ ((z + t) % 2 === 0 ? 1 : 0); } } }
  return m;
}
export function malQr(canvas, text) { const m = qr(text); if (!m) return false; const p = 6, r = 4, n = (m.length + r * 2) * p, k = canvas.getContext('2d'); canvas.width = canvas.height = n; k.fillStyle = '#fff'; k.fillRect(0, 0, n, n); k.fillStyle = '#000'; m.forEach((z, i) => z.forEach((w, j) => { if (w) k.fillRect((j + r) * p, (i + r) * p, p, p); })); return true; }
