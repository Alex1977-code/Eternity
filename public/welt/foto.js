// Lädt die Fotoscans: Oberflächen als Textur-Stapel, Bäume, Felsen und Gras als fertige Netze.
import * as THREE from 'three';
import { U } from './gemeinsam.js';
import { GUETE } from './guete.js';

const GR = GUETE.foto;
const leinwand = () => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(GR, GR); const c = document.createElement('canvas'); c.width = c.height = GR; return c; };
async function pixel(name) {
  const a = await fetch(`foto/${name}.webp`); if (!a.ok) throw new Error(`foto/${name}.webp fehlt`);
  const b = await createImageBitmap(await a.blob(), { colorSpaceConversion: 'none' });
  const c = leinwand(), k = c.getContext('2d', { willReadFrequently: true }); k.setTransform(1, 0, 0, -1, 0, GR); k.drawImage(b, 0, 0, GR, GR); b.close();      // selbst spiegeln: Safari vor 17 überliest imageOrientation
  return k.getImageData(0, 0, GR, GR).data;
}
async function stapel(namen, farbe, aniso) {
  const daten = new Uint8Array(GR * GR * 4 * namen.length);
  (await Promise.all(namen.map((n) => pixel(farbe ? n : `${n}_n`)))).forEach((d, i) => daten.set(d, i * GR * GR * 4));
  const t = new THREE.DataArrayTexture(daten, GR, GR, namen.length);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}
export const BODEN = ['coast_sand_01', 'leafy_grass', 'forest_ground_04', 'rock_face_03', 'dark_rock', 'burned_ground_01'];
export const BAU = ['reed_roof_04', 'clay_roof_tiles_02', 'roof_slates_02', 'brick_wall_001', 'clay_plaster', 'white_plaster_rough_01', 'rock_face_03', 'wood_planks', 'concrete_wall_001', 'farm_soil', 'castle_brick_07'];

export const natur = {};
export async function ladeFotos(renderer) {
  const an = Math.min(GUETE.aniso, renderer.capabilities.getMaxAnisotropy()), lader = new THREE.TextureLoader();
  const bild = async (n, farbe = true, mehr = {}) => { const t = await lader.loadAsync(`foto/${n}.webp`); t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; Object.assign(t, mehr); natur[n] = t; };
  const [bf, bn, hf, hn, roh] = await Promise.all([stapel(BODEN, true, an), stapel(BODEN, false, an), stapel(BAU, true, an), stapel(BAU, false, an), fetch('foto/natur.bin').then((r) => r.arrayBuffer()),
    ...['blatt_a', 'blatt_c', 'ast_a', 'ast_c', 'stamm_a', 'stamm_b', 'stamm_c', 'bueschel_a', 'bueschel_b', 'bueschel_c', 'fels0', 'fels1', 'fels2', 'grass_medium_01', 'shrub_04', 'palm_bark'].map((n) => bild(n, true, /blatt|ast|stamm|grass|shrub|fels/.test(n) ? { flipY: false } : {})),
    ...['stamm_n_a', 'stamm_n_b', 'stamm_n_c', 'bueschel_a_n', 'bueschel_b_n', 'bueschel_c_n', 'fels0_n', 'fels1_n', 'fels2_n', 'palm_bark_n'].map((n) => bild(n, false, /stamm|fels/.test(n) ? { flipY: false } : {})), bild('wolken', false)]);
  U.uBodenF.value = bf; U.uBodenN.value = bn; U.uBauF.value = hf; U.uBauN.value = hn;
  natur.wolken.wrapT = THREE.ClampToEdgeWrapping; U.uWolken.value = natur.wolken;
  const n = new DataView(roh).getUint32(0, true), kopf = JSON.parse(new TextDecoder().decode(new Uint8Array(roh, 4, n))), arten = { Float32Array, Int8Array, Uint16Array, Uint32Array };
  natur.info = kopf.info;
  natur.feld = (name) => { const [o, l, t] = kopf[name]; return new arten[t](roh, 4 + n + o, l); };
  natur.netz = (name) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(natur.feld(name + '_p'), 3)); g.setAttribute('normal', new THREE.BufferAttribute(natur.feld(name + '_n'), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(natur.feld(name + '_t'), 2)); g.setIndex(new THREE.BufferAttribute(natur.feld(name + '_i'), 1)); return g;
  };
}

// Shader-Bausteine: Foto ohne sichtbare Kachelwiederholung, Fotorelief auf beliebigen Flächen
export const FOTO = /* glsl */`
precision highp sampler2DArray;
vec4 foto(sampler2DArray t, vec2 uv, float lage){
  float k = n2(uv * 0.45 + lage * 7.0) * 7.0, i = floor(k), f = smoothstep(0.25, 0.75, fract(k)); vec2 dx = dFdx(uv), dy = dFdy(uv);
  return mix(textureGrad(t, vec3(uv + sin(vec2(3.0, 7.0) * i), lage), dx, dy), textureGrad(t, vec3(uv + sin(vec2(3.0, 7.0) * (i + 1.0)), lage), dx, dy), f);
}
// Tangentenraum aus den Ableitungen, deshalb braucht kein Netz eigene Tangenten
vec3 fotorelief(vec3 N, vec3 tn, vec2 uv, float st){
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 ux = dFdx(uv), uy = dFdy(uv);
  vec3 a = cross(py, N), b = cross(N, px), T = a * ux.x + b * uy.x, B = a * ux.y + b * uy.y; float m = max(dot(T, T), dot(B, B));
  if (m <= 0.0) return N; float s = inversesqrt(m); return normalize(T * s * tn.x * st + B * s * tn.y * st + N * tn.z);
}`;
