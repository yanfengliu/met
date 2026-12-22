/** A carving in the round, in millimetres, centred between the eyes with +Z forward.
 * Each portrait has its own breadth, profile, tilt, weathering and coiffure. The lids
 * bound an uncoloured globe and the mouth is cut into the surface of the lips. */
import { bell, curve, oval, place, shell, spot, sweep, TAU, turn } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { clamp, lerp, mix, noise, smooth, Z } from './vec.js';
import type { V3 } from './vec.js';

export interface Face {
  /** Relative angular and vertical sampling, for portraits seen as part of a full figure. */
  readonly sampling?: number;
  /** Smooth transitions through the temples and jaw on polished portraits. */
  readonly polished?: boolean;
  readonly distant?: number;
  /** Follow the contours of open eyes and the lips with the portrait grid. */
  readonly trace?: boolean;
  /** Omit the separate ear when enclosed by a low roll of hair. */
  readonly coveredEars?: boolean;
  /** Cheek and jaw width relative to the tranquil head of Rogers's Ruth. */
  readonly width?: number;
  readonly jaw?: number;
  readonly brow?: number;
  readonly bridge?: number;
  readonly smile?: number;
  readonly bow?: number;
  /** A final local adjustment to this sitter’s face before cutting the hair. */
  readonly planes?: (p: V3) => V3;
  readonly closed?: boolean;
  readonly parted?: number;
  readonly worn?: number;
  readonly young?: number;
  readonly beard?: number;

  /** Follow a wave across the scalp. Return the new row height and radial relief in mm. */
  readonly comb?: (height: number, angle: number) => readonly [number, number];
  /** Relief of the locks and sockets along one continuous surface of the skull. */
  readonly hair?: (x: number, y: number, z: number) => number;
}

// Y, half-width, forehead or face plane, back. Under the chin the back runs into the throat.
const outline = [
  [-100, 8, 55, 43], [-98, 18, 64, 30], [-94, 28, 70, 14], [-88, 37, 73, -2],
  [-79, 44, 73, -18], [-73, 47.5, 72, -31], [-66, 51, 73, -44],
  [-56, 55, 74, -57], [-48, 58, 75, -68], [-40, 62, 75, -79],
  [-32, 67, 75, -87], [-23, 70, 75, -93], [-15, 72, 75, -98],
  [-8, 73, 74, -101], [0, 73, 73, -103], [8, 73, 74, -104],
  [16, 72, 77, -104], [26, 72, 78, -103], [40, 73, 77, -100],
  [56, 71, 74, -96], [70, 65, 67, -88], [84, 56, 55, -76],
  [94, 46, 39, -64], [102, 31, 20, -48], [107, 13, .2, -30], [108, 4, -10, -21],
] as const;

/** Hand-placed cross sections. In the face the width shrinks more slowly towards the nose
 * than an ellipse would. The flat temples meet a deeper, rounded back. */
function section(y: number, style: Face): readonly [number, number, number] {
  let k = 0;
  while (k + 2 < outline.length && (outline[k + 1]?.[0] ?? 0) < y) k++;
  const a = outline[k]?.[0] ?? 0, b = outline[k + 1]?.[0] ?? 0;
  const u = k + clamp((y - a) / (b - a), 0, 1);
  const width = curve(outline, u, 1) * (style.width ?? 1);
  const jaw = (style.jaw ?? 0) * bell((y + 66) / 23);
  return [width * (1 + jaw), curve(outline, u, 2), curve(outline, u, 3)];
}

/** A soft turn through stations of unequal spacing. Filter in millimetres,
 * keeping the ends at the pole of the skull and under the chin fixed. */
function rounded(h: number, s: Face): V3 {
  const offset = Math.min(4, (108 - h) / 4, (h + 100) / 4);
  let x = 0, y = 0, z = 0;
  for (const [j, w] of [1, 8, 28, 56, 70, 56, 28, 8, 1].entries()) {
    const p = section(h + (j - 4) * offset, s);
    x += p[0] * w;
    y += p[1] * w;
    z += p[2] * w;
  }
  return [x / 256, y / 256, z / 256];
}

function eyelid(x: number, style: Face): readonly [number, number, number] {
  const u = clamp((x - 30) / 15.7, -1, 1);
  const span = Math.pow(Math.max(0, 1 - u * u), .74);
  const axis = .7 * u - (style.closed ? 4.5 : 1.3);
  return [axis + (style.closed ? -1 : 7.1 - 1.4 * u) * span, axis - (style.closed ? 1.1 : 4.6) * span, span];
}

function mouth(x: number, style: Face): readonly [number, number] {
  const u = x / (19.4 + 4 * (style.smile ?? 0)), w = 1 - smooth(.72, 1.12, u);
  const y = -56 + (style.smile ?? 0) * 6 * Math.min(1, u * u) - 1.4 * u * u + (style.bow ?? 1) * 1.1 * bell((x - 6) / 4);
  return [y, w];
}

/** Model the cheek planes and the relief of the brow and features in the same surface.
 * Coordinates for brows, nostrils, lip margins and eyelids follow the front of gr10.124.1.R
 * and Postdlf's views of Ruth. There is no separate nose stuck to the marble. */
function features(x0: number, y: number, s: Face): number {
  const x = Math.abs(x0);
  const youth = s.young ?? 0, strength = s.brow ?? .7;
  const brow = 13 + 4 * bell((x - 34) / 16) - 5 * smooth(37, 57, x);
  let z = 0;
  z += (6 + 4 * youth) * spot((x - 39) / 20, (y + 22) / 19);
  z -= (2.8 - 2 * youth) * spot((x - 45) / 16, (y + 46) / 15);
  z += 2.6 * spot((x - 21) / 14, (y + 39) / 13);
  z += 2.6 * spot(x / 23, (y + 88) / 10) - 3.6 * spot(x / 17, (y + 69.5) / 4.1);
  // Upper orbital margin, deep inner corner, globe and the stronger upper lid.
  if (y > -45 && y < 52) {
    const [upper, lower, span] = eyelid(x, s);
    const width = s.trace ? 1 - smooth(11.8, 16.3, Math.abs(x - 30)) : 1 - smooth(14.7, 18, Math.abs(x - 30));
    z += (2.7 + 2.35 * strength) * spot((x - 28) / 23, (y - brow) / 7);
    z -= 7.3 * spot((x - 28) / 21, (y - 2) / 12);
    z -= 7.4 * spot((x - 15) / 8, (y - 2.2) / 8);
    z -= 1.3 * spot((x - 50) / 10, (y - 3) / 9);
    z += (6 - 2.5 * (s.closed ? 1 : 0)) * spot((x - 30) / 14.3, y / 8.8);
    z += width * ((s.polished ? 2.25 : 2.8) * bell((y - upper - .85) / (s.polished ? 2.46 : 1.9))
      - (s.polished ? 1.22 : 1.75) * bell((y - upper - 3.8) / 1.85));
    z -= width * (s.polished ? .69 : 1.35) * bell((y - upper + .8) / (s.polished ? 1.27 : .83));
    if (!s.closed) z += span * ((s.polished ? 1.4 : 2) * bell((y - lower + 1.1) / (s.polished ? 2.12 : 1.52))
      - (s.polished ? .79 : 1.45) * bell((y - lower - .55) / (s.polished ? 1.13 : .8)));
    z += 1.4 * spot((x - 30) / 20, (y + 8) / 5);
  }
  // Nasion, narrow bridge, tip, short wings and the cut of the nostrils.
  const nasal = smooth(-44, -32, y) * (1 - smooth(7, 26, y));
  const b = bell((y - 14) / 15), t = bell((y + 31) / 8), eroded = s.worn ?? 0;
  const w = 8.2 + 4.6 * b + 3.1 * t;
  z += (s.bridge ?? 1) * (1 - .35 * youth) * (8 + 8 * smooth(14, -31, y) + 4 * t) * nasal * Math.exp(-Math.pow(x / w, 2.3));
  if (s.trace) {
    z += 2.6 * spot((x - 27) / 12, (y + 2.6) / 4.8) - 1.1 * spot((x - 31) / 14, (y + 6.3) / 1.2);
    z += 1.46 * spot((x - 11) / 4.3, (y + 32.9) / 4.7) - .91 * spot(x / 8, (y + 32.7) / 4);
  }
  z += (9 - 4 * eroded) * spot((x - 10) / 5.2, (y + 34) / 5.8);
  z -= 4.3 * spot((x - 9) / 3.55, (y + 37.6 - .27 * (x - 9)) / 1.6);
  z += 2.3 * spot(x / 3, (y + 39) / 4.3);
  z -= eroded * (5.8 + 2.55 * noise(x0 / 3.7, y / 2.8)) * spot((x0 + 2) / 10, (y + 32) / 9);
  z -= 1.5 * spot(x / 2.7, (y + 45) / 5);
  z += 1.3 * spot((x - 4.4) / 2.7, (y + 44) / 5.8);
  if (y < -28 && y > -82 && x < 38) {
    const [line, weight] = mouth(x, s);
    const dy = y - line, open = (s.parted ?? .65) * bell(x / 13);
    z += (s.beard ?? 0) * spot(x / 27, (y + 62) / 20);
    z += 2.45 * spot(x / 21, dy / 13);
    z += weight * (4.7 * bell((dy - open - 3.05) / 3.6) + 6.9 * bell((dy + open + 4.7) / 4.72) * bell(x / 17));
    z -= weight * (2.25 + open) * bell(dy / (1.1 + open));
    z -= 1.6 * spot((x - 20) / 3, dy / 3.4);
  }
  return z;
}

function reliefShade(x: number, y: number, s: Face): number {
  let f = 1;
  if (x < 53 && y > -14 && y < 16) {
    const [top, low, span] = eyelid(x, s);
    f -= .32 * bell((y - top + 1) / 1.08) * (1 - smooth(14, 17, Math.abs(x - 30)));
    f -= (s.trace ? .23 : .11) * span * bell((y - low - 1) / 1.36);
    f -= .13 * spot((x - 27) / 18, y / 10);
  }
  if (y < -27 && x < 27) {
    const [v, w] = mouth(x, s);
    f -= .6 * w * bell((y - v) / (1 + (s.parted ?? .65)));
    f -= .45 * spot((x - 9) / 3.9, (y + 38 - .27 * (x - 9)) / 2);
  }
  return Math.max(.12, f);
}

function ear(out: Out, side: number, s: Face): void {
  const worn = s.worn ?? 0;
  const roots: V3 = [side * 70 * (s.width ?? 1), -17, -11];
  place(out, roots, turn(66 * side, -9, -9 * side), 1, () => {
    oval(out, [0, 0, 0], [12.3, 23.8, 8.2], turn(0, 0, 9 * side), [8, 22],
      ([x, y, z]) => [x, y, z - 4.6 * smooth(0, 7, z) * spot(x / 7, (y - 1) / 14)]);
    if (out.far) return;
    const helix: Node[] = [[-4, -8, 5, 1], [-9, 4, 4, 2.1], [-8, 15, 4, 2.7], [0, 20, 4, 2.42],
      [8, 15, 3, 2.7], [10.6, 4, 3, 2.9], [7, -10, 4, 2.5], [2, -18, 5, 2.2], [0, -19, 4, 1]];
    sweep(out, helix.map(([x, y, z, r]) => [x * side, y, z - worn, r]), { sides: [4, 8], front: Z });
    sweep(out, [[side, -14, 5, 1], [5 * side, -2, 6, 2.4], [3 * side, 11, 5, 2.1], [0, 13, 5, .7]]);
    oval(out, [-5 * side, -5, 6], [3.3, 5.4, 3.5], undefined, [5, 10]);
  });
}

/** Match the direction of the rim with the vertex rows. A straight grid
 * cuts alternating teeth in the shadow on a very narrow curved lip. */
function trace(y: number, x: number, s: Face): number {
  if (y < -27 && y > -82 && x < 31) {
    const [line] = mouth(x, s);
    return y + (line + 56) * bell((y + 56) / 8.6) * smooth(31, 22, x);
  }
  if (y < -25 || y > 24 || x < 7 || x > 52) return y;
  const [top, low, span] = eyelid(x, s);
  const k = smooth(0, .57, span);
  const lift = (top - 5.8) * bell((y - 5.8) / 7.5);
  const drop = (low + 5.9) * bell((y + 5.9) / 6.2);
  return y + .89 * (lift + drop) * k;
}

/** More stations around the eyes, nose and mouth, with finer angular steps across the face.
 * Closed even where the part is seen from underneath. */
export function visage(out: Out, s: Face): void {
  const hair = s.hair ?? s.comb;
  const rows: number[] = [];
  outline.forEach(([h], i) => {
    const next = outline[i + 1]?.[0];
    if (next === undefined) return;
    const step = h >= -73 && h <= 16 ? 1.08 : hair && h > 0 ? 1.52 : 4.2;
    const n = out.far
      ? (hair && h >= -73 && (s.distant ?? 1) > .8 ? 2 : 1)
      : Math.max(2, Math.round((next - h) * (s.sampling ?? 1) / step));
    for (let k = 0; k < n; k++) rows.push(mix(h, next, k / n));
  });
  rows.push(108);
  const sections = rows.map(y => s.polished ? rounded(y, s) : section(y, s));
  const at = (height: number, start: number): V3 => {
    let j = start;
    while (j > 0 && height < (rows[j] ?? height)) j--;
    while (j + 1 < rows.length && height > (rows[j + 1] ?? height)) j++;
    const a = sections[j] ?? [0, 0, 0], b = sections[j + 1];
    const low = rows[j] ?? height, high = rows[j + 1] ?? height;
    return b && high > low ? lerp(a, b, (height - low) / (high - low)) : a;
  };
  const angle = (a: number): number => a - (s.polished ? .582 : hair ? .45 : .63) * Math.sin(a);
  const n = out.far ? Math.round((hair ? 56 : 32) * (s.distant ?? 1)) : Math.round((hair ? 158 : 124) * (s.sampling ?? 1));
  const count = rows.length - 1;
  const shades = new Float32Array(n * rows.length);
  shell(out, n, count, (a, t) => {
    const j = Math.round(t * count), i = Math.round(a / TAU * n);
    const base = rows[j] ?? 0;
    const wave = s.comb?.(base, angle(a));
    const row = wave?.[0] ?? base;
    const [w, front, back] = row === base ? sections[j] ?? [0, 0, 0] : at(row, j);
    const alpha = angle(a), x = w * Math.sin(alpha);
    const h = s.trace && Math.cos(alpha) > 0 ? trace(row, Math.abs(x), s) : row;
    const y = h + (s.young ?? 0) * Math.max(-h, 0) * .17;
    const middle = (front + back) * .5, radius = (front - back) * .5;
    const cos = Math.cos(alpha);
    let z = middle + radius * cos;
    if (cos > 0) {
      const f = smooth(0, .43, cos);
      z += f * (radius * (Math.pow(cos, .72) - cos) + features(x, h, s) * smooth(-100, -87, h));
    }
    shades[j * n + i] = cos > 0 ? reliefShade(Math.abs(x), h, s) : 1;
    const wear = (s.worn ?? 0) * (noise(x / 22, y / 18, z / 18) * .58 + noise(x / 6, y / 7, z / 7) * .18);
    const p = s.planes?.([x, y, z]) ?? [x, y, z];
    const depth = wave?.[1] ?? s.hair?.(...p) ?? 0;
    const relief = depth / Math.max(1, Math.hypot(x, y - 5, z + 12));
    return [p[0] + wear * Math.sin(alpha) + p[0] * relief, p[1] + (p[1] - 5) * relief, p[2] + wear * cos + (p[2] + 12) * relief];
  }, (a, t) => shades[Math.round(t * count) * n + Math.round(a / TAU * n)] ?? 1);
  if (s.coveredEars) return;
  ear(out, -1, s);
  ear(out, 1, s);
}
