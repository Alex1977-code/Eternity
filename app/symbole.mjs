// Macht aus public/img/symbol.png alle Symbolgrößen. PNG lesen, verkleinern und schreiben ohne fremde Pakete.
import { inflateSync, deflateSync, crc32 as zlibCrc } from 'node:zlib';

const crc32 = zlibCrc || ((b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; });
export function liesPng(b) {
  if (b.readUInt32BE(0) !== 0x89504e47) throw new Error('symbol.png ist kein PNG-Bild'); let o = 8, B, H, art; const teile = [];
  while (o < b.length) { const n = b.readUInt32BE(o), t = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + n); if (t === 'IHDR') { B = d.readUInt32BE(0); H = d.readUInt32BE(4); art = d[9]; if (d[8] !== 8 || ![2, 6].includes(art) || d[12]) throw new Error('symbol.png muss 8 Bit RGB oder RGBA ohne Zeilensprung haben'); } else if (t === 'IDAT') teile.push(d); o += n + 12; }
  const k = art === 6 ? 4 : 3, roh = inflateSync(Buffer.concat(teile)), w = B * k, z = Buffer.alloc(w * H), aus = new Uint8Array(B * H * 4);
  for (let y = 0, q = 0; y < H; y++) { const f = roh[q++]; for (let x = 0; x < w; x++) {
    const l = x >= k ? z[y * w + x - k] : 0, u = y ? z[(y - 1) * w + x] : 0, e = x >= k && y ? z[(y - 1) * w + x - k] : 0; let v = roh[q++];
    if (f === 1) v += l; else if (f === 2) v += u; else if (f === 3) v += (l + u) >> 1; else if (f === 4) { const p = l + u - e, a = Math.abs(p - l), c = Math.abs(p - u), g = Math.abs(p - e); v += a <= c && a <= g ? l : c <= g ? u : e; } z[y * w + x] = v; } }
  for (let i = 0; i < B * H; i++) { for (let c = 0; c < 3; c++) aus[i * 4 + c] = z[i * k + c]; aus[i * 4 + 3] = k === 4 ? z[i * k + 3] : 255; }
  return { B, H, d: aus };
}
export function schreibPng({ B, H, d }) {
  const roh = Buffer.alloc((B * 4 + 1) * H); for (let y = 0; y < H; y++) { const o = y * (B * 4 + 1); roh[o] = y ? 2 : 0; for (let x = 0; x < B * 4; x++) roh[o + 1 + x] = d[y * B * 4 + x] - (y ? d[(y - 1) * B * 4 + x] : 0); }
  const stueck = (t, b) => { const n = Buffer.alloc(4), m = Buffer.concat([Buffer.from(t, 'latin1'), b]), c = Buffer.alloc(4); n.writeUInt32BE(b.length); c.writeUInt32BE(crc32(m) >>> 0); return Buffer.concat([n, m, c]); };
  const k = Buffer.alloc(13); k.writeUInt32BE(B, 0); k.writeUInt32BE(H, 4); k[8] = 8; k[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), stueck('IHDR', k), stueck('IDAT', deflateSync(roh, { level: 9 })), stueck('IEND', Buffer.alloc(0))]);
}
// Das Bild mit dem Anteil `teil` mittig auf ein Quadrat der Kante n setzen, Rest in der Eckfarbe. Jeder Punkt mittelt 4×4 Proben.
export function symbol(bild, n, teil = 1) {
  const d = new Uint8Array(n * n * 4), ecke = [...bild.d.subarray(0, 3)], P = Math.max(4, Math.ceil(bild.B / n / teil) * 2);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const s = [0, 0, 0]; for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) {
    const u = ((x + (i + 0.5) / P) / n - 0.5) / teil + 0.5, v = ((y + (j + 0.5) / P) / n - 0.5) / teil + 0.5; let f = ecke;
    if (u >= 0 && u < 1 && v >= 0 && v < 1) { const fx = Math.min(bild.B - 1, Math.max(0, u * bild.B - 0.5)), fy = Math.min(bild.H - 1, Math.max(0, v * bild.H - 0.5)), x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(bild.B - 1, x0 + 1), y1 = Math.min(bild.H - 1, y0 + 1), a = fx - x0, b = fy - y0, q = (X, Y, c) => { const o = (Y * bild.B + X) * 4, al = bild.d[o + 3] / 255; return bild.d[o + c] * al + ecke[c] * (1 - al); };
      f = [0, 1, 2].map((c) => (q(x0, y0, c) * (1 - a) + q(x1, y0, c) * a) * (1 - b) + (q(x0, y1, c) * (1 - a) + q(x1, y1, c) * a) * b); }
    for (let c = 0; c < 3; c++) s[c] += f[c]; }
    for (let c = 0; c < 3; c++) d[(y * n + x) * 4 + c] = Math.round(s[c] / P / P); d[(y * n + x) * 4 + 3] = 255; }
  return schreibPng({ B: n, H: n, d });
}
export const eckfarbe = (bild) => `#${[...bild.d.subarray(0, 3)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
