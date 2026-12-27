/** Case floors. Each labelled case gets one square in a red-channel atlas. Empty squares retain the stand's usual analytic shadow. */
import { DataTexture, LinearFilter, RedFormat } from 'three';

export const CONTACT = 24, DIFFUSE = 8, PITCH = 32, COLUMNS = 64;
export const RECORD = 7 + (CONTACT * CONTACT + 2 * DIFFUSE * DIFFUSE) / 8;

/** Expand the compact case prints once. No mesh data or form builders are needed here. */
export function shadows(table: string, cases: readonly { readonly id: number }[]): DataTexture {
  const bytes = atob(table), width = COLUMNS * PITCH, height = PITCH * Math.ceil(cases.length / COLUMNS);
  const data = new Uint8Array(width * height), index = new Map(cases.map((e, i) => [e.id, i]));
  const fade = Array.from({ length: PITCH }, (_, i) => {
    const t = Math.min(1, Math.max(0, Math.min(i - 1, PITCH - 2 - i) / 5));
    return t * t * (3 - 2 * t);
  });
  const broad = new Uint8Array(DIFFUSE * DIFFUSE), rows = [-width, 0, width];
  for (let k = 0; k < bytes.length; k += RECORD) {
    const id = bytes.charCodeAt(k) + bytes.charCodeAt(k + 1) * 256 + bytes.charCodeAt(k + 2) * 65536;
    const slot = index.get(id);
    if (slot === undefined) continue;
    const base = PITCH * ((slot % COLUMNS) + width * Math.floor(slot / COLUMNS));
    // The unused bottom row holds width and depth as two little-endian pairs, in tenths of a millimetre.
    for (let t = 0; t < 4; t++) data[base + t] = bytes.charCodeAt(k + 3 + t);
    const bits = (i: number): number => bytes.charCodeAt(k + 7 + (i >> 3)) >> (i & 7);
    for (let i = 0; i < broad.length; i++) broad[i] = (bits(CONTACT * CONTACT + i * 2) & 3) ** 2;
    // Bilinear interpolation of the diffuse field. Leave an empty rim, clear of neighbouring tiles.
    for (let y = 2; y < PITCH - 2; y++) {
      const v = (y + .5) * DIFFUSE / PITCH - .5, b = Math.floor(v), dy = v - b;
      for (let x = 2; x < PITCH - 2; x++) {
        const u = (x + .5) * DIFFUSE / PITCH - .5, a = Math.floor(u), dx = u - a;
        const p = a + b * DIFFUSE;
        const lo = (1 - dx) * (broad[p] ?? 0) + dx * (broad[p + 1] ?? 0);
        const hi = (1 - dx) * (broad[p + DIFFUSE] ?? 0) + dx * (broad[p + DIFFUSE + 1] ?? 0);
        data[base + x + width * y] = Math.round(8 * (fade[x] ?? 0) * (fade[y] ?? 0) * ((1 - dy) * lo + dy * hi));
      }
    }
    // Soften only one texel at each contact edge. The kernel sums to 150, leaving headroom for up to 72 of diffuse shade.
    for (let i = 0; i < CONTACT * CONTACT; i++) if (bits(i) & 1) {
      const margin = (PITCH - CONTACT) / 2, p = base + margin + i % CONTACT + (margin + Math.floor(i / CONTACT)) * width;
      for (const dy of rows) {
        const w = dy === 0 ? 18 : 6, j = p + dy;
        data[j - 1] = (data[j - 1] ?? 0) + w;
        data[j] = (data[j] ?? 0) + 3 * w;
        data[j + 1] = (data[j + 1] ?? 0) + w;
      }
    }
  }
  const atlas = new DataTexture(data, width, height, RedFormat);
  atlas.minFilter = atlas.magFilter = LinearFilter;
  atlas.needsUpdate = true;
  return atlas;
}
