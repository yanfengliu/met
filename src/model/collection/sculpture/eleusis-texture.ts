/** The finish of 14.130.9. Generate once from the same strokes and lofts as the two closed solids.
 * Store normals in the slab's local XYZ, shadow and wear in alpha. Unlabelled linear bytes,
 * left to right, bottom row first. A filtered sample averages the normals before renormalization.
 */
import { eleusisField } from './eleusis.js';
import type { Relief } from './eleusis-tools.js';
import { clamp, hash, mix, smooth } from './vec.js';

const TILE = 224;
export const ELEUSIS_WIDTH = 2 * TILE + 1;
export const ELEUSIS_HEIGHT = 3 * TILE + 1;

function spot(x: number, y: number, a: number, b: number, w: number, h: number): number {
  const u = (x - a) / w, v = (y - b) / h;
  const z = Math.max(0, 1 - u * u - v * v);
  return z * z;
}

/** A row of the darker patches left by weathering, between staggered rows of irregular centres. */
function blotches(row: Float32Array, j: number, scale: number, period: number, add = 0): void {
  const spacing = scale * period, inv = 1 / spacing;
  const v = Math.floor(j * inv), seed = Math.round(100 * period);
  const f = smooth(0, spacing, j - v * spacing);
  const shift = (period < 4 ? -.36 : .25) * j;
  let u = Math.floor(shift * inv), t = shift * inv - u;
  let a = mix(hash(u, v, seed), hash(u, v + 1, seed), f);
  let i = 0;
  while (i < row.length) {
    u++;
    const b = mix(hash(u, v, seed), hash(u, v + 1, seed), f);
    for (; t < 1 && i < row.length; t += inv) {
      const value = a + (b - a) * t * t * (3 - 2 * t);
      row[i] = add ? (row[i] ?? 0) + add * value : value;
      i++;
    }
    a = b;
    t -= 1;
  }
}

/** Erode the broken surfaces at both scales. Restrict the more expensive point
 * work to the damaged faces, ends of fingers and the large chip in the left arm.
 */
function fractures(r: Relief): void {
  const scuffs = [
    [42,191,24,42,3.9], [150,244,10,17,3.3], [141,199,13,10,1.8], [220,150,6,13,3.8],
    [243,153,6,7,3.8], [305,124,15,12,3.8], [75,112,11,16,1.6], [350,76,17,19,1.8],
    [244,252,18,16,1.3], [268,360,10,10,2.6], [374,286,19,24,1.4], [231,327,16,45,1.8],
  ] as const;
  for (const [cx,cy,w,h,depth] of scuffs) {
    r.patch(cx - w, cy - h, cx + w, cy + h, (x,y,z,k) => {
      const amount = spot(x, y, cx, cy, w, h);
      if (amount <= 0 || z < 2) return z;
      const chips = hash(.41 * x - .18 * y, .21 * x + .48 * y);
      const rough = (.56 * (chips - .5) + .74 * (hash(4 * x, 4 * y) - .5)) * depth * amount;
      if (rough < 0) r.stain[k] = (r.stain[k] ?? 0) - .12 * rough;
      return z + rough;
    });
  }
}

/** The old edges wander very slightly and the breaks are rougher than the dressed
 * surfaces. At close range sample their displacement across a few millimetres.
 */
function weather(r: Relief, scale: number): void {
  const { w, h, stride, z } = r;
  const a = new Float32Array(stride), b = new Float32Array(stride);
  const before = z.slice();
  const margin = Math.ceil(2 * scale);
  for (let j = margin; j <= h - margin; j++) {
    const reach = scale * (r.y(j) < 224 ? .52 : 1.07);
    blotches(a, j, scale, 5.7);
    blotches(b, j, scale, 3.6);
    for (let i = margin; i <= w - margin; i++) {
      const k = j * stride + i;
      const px = (a[i] ?? 0) - .5, py = (b[i] ?? 0) - .5;
      const fine = hash(i, j, 90) - .5;
      const tx = i + reach * (px + .19 * fine), ty = j + reach * (py - .21 * fine);
      const u = Math.floor(tx), v = Math.floor(ty), p = v * stride + u;
      const z0 = mix(before[p] ?? 0, before[p + 1] ?? 0, tx - u);
      const z1 = mix(before[p + stride] ?? 0, before[p + stride + 1] ?? 0, tx - u);
      const pits = (px + .74 * py + .91 * fine) * .49;
      z[k] = mix(z0, z1, ty - v) + pits;
    }
  }
}

/** The brown islands on the central fragment, dark rubs along the plinth and wear beneath the moulding. */
function wear(x: number, y: number, marble: number, fine: number, mottling: number): number {
  let amount = (fine - .5) * .15 + (mottling - .5) * .49;
  if (marble && y > 215 && y < 395 && x > 184 && x < 275) {
    const cloud = .84 * spot(x, y, 228, 326, 26, 73) + .62 * spot(x, y, 258, 275, 16, 46)
      + .79 * spot(x, y, 220, 252, 31, 30) + .36 * spot(x, y, 214, 319, 21, 29);
    amount += Math.min(1, cloud + .2 * spot(x, y, 197, 286, 13, 25)) * (.1 + .51 * smooth(.31, .72, .29 * fine + .71 * mottling));
  }
  if (y > 570) amount += .65 * spot(x, y, 89, 608, 23, 17) + .62 * spot(x, y, 337, 615, 20, 20);
  if (x < 75 && y > 143 && y < 242) amount += .22 * spot(x, y, 42, 193, 33, 51);
  if (y < 90) amount += .21 * spot(x, y, 79, 48, 45, 24) + .19 * spot(x, y, 362, 43, 83, 20);
  return amount;
}

/** The warm tile and the worker tile have identical UV bounds. Size measures one of
 * the six square patches of the slab. A complete tile stores (2s + 1) × (3s + 1) samples.
 */
export function eleusisTile(size = TILE): Uint8Array {
  if (!Number.isSafeInteger(size) || size < 1) throw new RangeError('Invalid Eleusinian relief tile size');
  const r = eleusisField(true, size);
  const scale = size / TILE;
  if (scale > 1) weather(r, scale);
  fractures(r);
  if (scale > 1) r.soften(scale);
  const { z, stain, w, h, stride, fragment } = r;
  const tile = new Uint8Array(z.length * 4);
  const rowWear = new Float32Array(stride);
  // Centred differences in millimetres with slightly stronger rake to keep the incisions legible.
  const invX = .0005 * w / 1.55, invY = .0005 * h / 2.27;
  const step = Math.max(1, Math.round(scale)), span = step * 3;
  for (let j = 0; j <= h; j++) {
    const y = r.y(j), row = j * stride, start = (h - j) * stride * 4;
    const dy = j === 0 || j === h ? 0 : stride;
    blotches(rowWear, j, scale, 5);
    blotches(rowWear, j, scale, 21, .78);
    for (let i = 0; i <= w; i++) {
      const k = row + i, d = start + i * 4;
      const dx = i === 0 || i === w ? 0 : 1;
      const center = z[k] ?? 0;
      const l = z[k - dx] ?? 0, right = z[k + dx] ?? 0;
      const a = z[k - dy] ?? 0, b = z[k + dy] ?? 0;
      const fine = hash(k, 42);
      const mottle = (rowWear[i] ?? 0) / 1.78;
      const nx = (l - right) * invX * 1.32 + (fine - .5) * .16;
      const ny = (b - a) * invY * 1.32 + (mottle - .5) * .29;
      const norm = 127.5 / Math.sqrt(1 + nx * nx + ny * ny);
      tile[d] = 128 + nx * norm;
      tile[d + 1] = 128 + ny * norm;
      tile[d + 2] = 128 + norm;
      const hollow = Math.max(0, step === 1 ? l + right + a + b - center * 4 :
        i >= step && i <= w - step && j >= step && j <= h - step ? (z[k - step] ?? 0) + (z[k + step] ?? 0)
          + (z[k - stride * step] ?? 0) + (z[k + stride * step] ?? 0) - center * 4 : 0);
      // Wider occlusion along the margins of the drapery, the face and the staffs.
      const penumbra = i >= span && i <= w - span && j >= span && j <= h - span ? Math.max(0, (z[k - span] ?? 0) + (z[k + span] ?? 0)
        + (z[k - stride * span] ?? 0) + (z[k + stride * span] ?? 0) - center * 4) : 0;
      const cavity = clamp((hollow * .44 + penumbra * .08) * invX / step, 0, .52);
      const id = fragment[k] ?? 0;
      const shade = (1 - (stain[k] ?? 0) - wear(r.x(i), y, id, fine, mottle)) * (1 - cavity) * (id ? 1.10 : 1);
      tile[d + 3] = clamp(shade, .18, 1.4) * 180 + .5;
    }
  }
  return tile;
}

export const eleusisRelief = /* glsl */ `
uniform sampler2D eleusisTile;
vec4 eleusisSample(vec2 uv) {
  vec2 size = vec2(textureSize(eleusisTile, 0));
  vec4 s = texture(eleusisTile, (uv * (size - 1.) + .5) / size);
  return vec4(normalize(s.xyz * 2. - 1.), s.w * (255. / 180.));
}
`;
