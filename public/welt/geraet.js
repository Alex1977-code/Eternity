// Was kann die Grafik dieses Geräts wirklich? Safari auf dem iPhone und ältere Android-Geräte sagen es nur auf Nachfrage.
import * as THREE from 'three';

// Bildspeicher für die Nachbearbeitung: halbe Genauigkeit mit Kantenglättung, sonst die nächstbeste Fassung, die sich beschreiben lässt
export function bildpuffer(renderer, msaa) {
  const gl = renderer.getContext(), halb = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const geht = (form) => { try { return [...(gl.getInternalformatParameter(gl.RENDERBUFFER, form, gl.SAMPLES) || [])]; } catch { return []; } };
  const farbe = geht(halb ? gl.RGBA16F : gl.RGBA8), tiefe = geht(gl.DEPTH_COMPONENT24);
  const samples = msaa ? Math.max(0, ...farbe.filter((n) => n <= msaa && tiefe.includes(n))) : 0;
  return { type: halb ? THREE.HalfFloatType : THREE.UnsignedByteType, samples, depthTexture: new THREE.DepthTexture(16, 16, THREE.UnsignedIntType) };
}
