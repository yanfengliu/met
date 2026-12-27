/**
 * Three far shapes drawn by hand for what hangs flat: a cloth, a painted scroll, a window's leaded pane. A box in the mean of its pattern's colours is a blank
 * board across a room, so one of these keeps a border and a lozenge in a second colour, the second stripes. The third keeps the middle of an empty frame open.
 * The temple model gets its own drawing as well. A work's own two colours are the two its near form shows most of.
 */
import type { FormShape } from '../../src/build/forms.js';
import type { Size } from '../../src/model/galleries/forms/work.js';
import type { Far } from './far.js';
import { outlineOf, seen, VIEWS } from './outline.js';
import { profileOf, PROFILES } from './profiles.js';
import type { Shown } from './tones.js';

type RGB = readonly [number, number, number];
/** How dark each corner lies and its share of the second colour, fixed by the drawing. */
export interface Drawn { readonly dark: readonly number[]; readonly second: readonly number[] }

const BORDER = 0.13;
/** The faces of a drawing on the unit square: corners counter-clockwise from the front, and whether they take the second colour. */
type Face = readonly [corners: readonly (readonly [x: number, y: number])[], second: 0 | 1];
const FRAMED: readonly Face[] = (() => {
  const a = BORDER, b = 1 - BORDER, l = 0.24, m = 0.5, out: readonly (readonly [number, number])[] = [[0, 0], [1, 0], [1, 1], [0, 1]], inn: readonly (readonly [number, number])[] = [[a, a], [b, a], [b, b], [a, b]], gem: readonly (readonly [number, number])[] = [[m, m - l], [m + l, m], [m, m + l], [m - l, m]];
  const face = (...f: (readonly [number, number] | undefined)[]): readonly (readonly [number, number])[] => f.flatMap((p) => (p ? [p] : []));
  return [
    ...[0, 1, 2, 3].map((i): Face => [face(out[i], out[(i + 1) % 4], inn[(i + 1) % 4], inn[i]), 1]),
    // The diamond's points lie midway along the sides. Split each concave field from the far corner to the nearest point.
    ...[0, 1, 2, 3].map((i): Face => [face(inn[(i + 1) % 4], gem[(i + 1) % 4], gem[i], inn[i]), 0]),
    [gem, 1],
  ];
})();
const STRIPED: readonly Face[] = [0, 0.16, 0.26, 0.44, 0.56, 0.74, 0.84, 1].flatMap((x, i, all): Face[] => { const y = all[i + 1]; return y === undefined ? [] : [[[[x, 0], [y, 0], [y, 1], [x, 1]], i % 2 ? 1 : 0]]; });

type Corner = readonly [number, number, number];
type FaceOf = (corners: readonly Corner[], normal: Corner, tone: number) => void;

/** The gilded model of Solomon's temple, 786829, needs its own skyline. The shallow plinth extends far in front of the hall and dome. */
function temple(add: FaceOf): void {
  const box = (a: number, b: number, c: number, d: number, e: number, f: number, tone: number): void => {
    add([[a, b, f], [d, b, f], [d, e, f], [a, e, f]], [0, 0, 1], tone);
    add([[d, b, c], [a, b, c], [a, e, c], [d, e, c]], [0, 0, -1], tone);
    add([[d, b, f], [d, b, c], [d, e, c], [d, e, f]], [1, 0, 0], tone);
    add([[a, b, c], [a, b, f], [a, e, f], [a, e, c]], [-1, 0, 0], tone);
    add([[a, e, f], [d, e, f], [d, e, c], [a, e, c]], [0, 1, 0], tone);
    add([[a, b, c], [d, b, c], [d, b, f], [a, b, f]], [0, -1, 0], tone);
  };
  box(-0.5, 0, -0.5, 0.5, 0.084, 0.5, 1);
  box(-0.43, 0.081, -0.425, 0.43, 0.36, 0.018, 0);
  box(-0.263, 0.35, -0.424, 0.263, 0.61, -0.045, 0);
  box(-0.18, 0.081, 0.011, 0.18, 0.46, 0.12, 0);
  box(-0.086, 0.081, 0.15, 0.086, 0.22, 0.28, 1);
  // Use the first point again at the seam. sin(2π) sits just below zero, across the half-byte rounding boundary.
  const rim = (i: number, r: number, y: number): Corner => [r * Math.sin((i % 8) * Math.PI / 4), y, -0.23 + r * Math.cos((i % 8) * Math.PI / 4)];
  for (let i = 0; i < 8; i += 1) {
    const a = (i + 0.5) * Math.PI / 4;
    add([rim(i, 0.15, 0.6), rim(i + 1, 0.15, 0.6), rim(i + 1, 0.14, 0.81), rim(i, 0.14, 0.81)], [Math.sin(a), 0, Math.cos(a)], 0);
    add([rim(i, 0.14, 0.81), rim(i + 1, 0.14, 0.81), [0, 1, -0.23]], [0.8 * Math.sin(a), 0.6, 0.8 * Math.cos(a)], 0);
  }
  add(Array.from({ length: 8 }, (_, i) => rim(7 - i, 0.15, 0.6)), [0, -1, 0], 0);
}

function drawn(faces: readonly Face[] | 'temple', open = false): Far & { readonly tones: Drawn } {
  const position: number[] = [], normal: number[] = [], index: number[] = [], second: number[] = [];
  const add = (corners: readonly (readonly [number, number, number])[], n: readonly [number, number, number], tone: number): void => {
    const first = position.length / 3;
    corners.forEach((c) => { position.push(c[0], c[1], c[2]); normal.push(...n); second.push(tone); });
    for (let i = 1; i + 1 < corners.length; i += 1) index.push(first, first + i, first + i + 1);
  };
  if (faces === 'temple') temple(add);
  else {
    for (const [corners, tone] of faces) add(corners.map(([x, y]) => [x - 0.5, y, 0.5] as const), [0, 0, 1], tone);
    const x = 0.5, z = 0.5;
    if (open) {
      // The reverse of each mitred rail and the four inward faces of the rebate.
      for (const [corners] of faces) add(corners.map(([a, b]) => [a - 0.5, b, -z] as const).reverse(), [0, 0, -1], 1);
      const u = x - BORDER, lo = BORDER, hi = 1 - BORDER;
      add([[-u, lo, z], [u, lo, z], [u, lo, -z], [-u, lo, -z]], [0, 1, 0], 0);
      add([[u, lo, z], [u, hi, z], [u, hi, -z], [u, lo, -z]], [-1, 0, 0], 0);
      add([[u, hi, z], [-u, hi, z], [-u, hi, -z], [u, hi, -z]], [0, -1, 0], 0);
      add([[-u, hi, z], [-u, lo, z], [-u, lo, -z], [-u, hi, -z]], [1, 0, 0], 0);
    } else add([[x, 0, -z], [-x, 0, -z], [-x, 1, -z], [x, 1, -z]], [0, 0, -1], 0);
    add([[x, 0, z], [x, 0, -z], [x, 1, -z], [x, 1, z]], [1, 0, 0], 0);
    add([[-x, 0, -z], [-x, 0, z], [-x, 1, z], [-x, 1, -z]], [-1, 0, 0], 0);
    add([[-x, 1, z], [x, 1, z], [x, 1, -z], [-x, 1, -z]], [0, 1, 0], 0);
    add([[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]], [0, -1, 0], 0);
  }
  return { shape: { position, normal, index }, outline: outlineOf({ position: Float32Array.from(position), index: Uint32Array.from(index) }, { w: 1, h: 1, d: 1 }), from: 0, family: 'board', triangles: index.length / 3, tones: { dark: second.map(() => 0), second } };
}

const HEM: readonly Face[] = [
  [[[0, 0], [1, 0], [1, 0.16], [0, 0.16]], 1],
  [[[0, 0.16], [1, 0.16], [1, 1], [0, 1]], 0],
];
const PANELS = [drawn(FRAMED), drawn(STRIPED), drawn(FRAMED.slice(0, 4), true), drawn('temple'), drawn(HEM)];
export const BOARDS: readonly Far[] = [...PANELS, ...PROFILES];

/** Which drawing a work's words ask for, if any. */
export function boardOf(words: string, size: Size): number | null {
  const { w, h, d } = size, special = profileOf(words, size);
  if (special !== null) return PANELS.length + special;
  if (words.startsWith('hanging taniko ')) return 4;
  if (words.startsWith('temple ')) return 3;
  if (words.startsWith('emptyframe ')) return 2;
  if (!/^(hanging|picture|pane|kakemono)\b/.test(words) || d > 0.16 * Math.max(w, h) || words.includes(' floor') || words.includes(' || ')) return null;
  return /\b(stripes|warps|andean|bands|geometric|bark|quilt)\b/.test(words) ? 1 : 0;
}

/** The two colours a work's front shows most of, linear light: the first where the drawing leaves its field, the second for its border or stripes. */
export function twoOf(near: FormShape, size: Size, looks: Pick<Shown, 'rough' | 'metal'>): { readonly first: RGB; readonly second: RGB } & Pick<Shown, 'rough' | 'metal'> {
  const side = 60, s = seen(near, size, VIEWS.front, side), seenAt: { readonly c: RGB; readonly edge: boolean }[] = [];
  let x0 = side, x1 = -1, y0 = side, y1 = -1;
  s.face.forEach((f, i) => { if (f >= 0) { x0 = Math.min(x0, i % side); x1 = Math.max(x1, i % side); y0 = Math.min(y0, Math.floor(i / side)); y1 = Math.max(y1, Math.floor(i / side)); } });
  s.face.forEach((f, i) => {
    if (f < 0) return;
    const u = s.u[i] ?? 0, v = s.v[i] ?? 0, corners = [near.index[3 * f] ?? 0, near.index[3 * f + 1] ?? 0, near.index[3 * f + 2] ?? 0], part = [1 - u - v, u, v], at = (k: number): number => corners.reduce((sum, q, n) => sum + (part[n] ?? 0) * (near.colour[3 * q + k] ?? 0), 0) / 255;
    const px = ((i % side) - x0) / Math.max(1, x1 - x0), py = (Math.floor(i / side) - y0) / Math.max(1, y1 - y0);
    seenAt.push({ c: [at(0) ** 2, at(1) ** 2, at(2) ** 2], edge: Math.min(px, 1 - px, py, 1 - py) < BORDER });
  });
  const light = ([r, g, b]: RGB): number => 0.3 * Math.sqrt(r) + 0.59 * Math.sqrt(g) + 0.11 * Math.sqrt(b), far = (a: RGB, b: RGB): number => (Math.sqrt(a[0]) - Math.sqrt(b[0])) ** 2 + (Math.sqrt(a[1]) - Math.sqrt(b[1])) ** 2 + (Math.sqrt(a[2]) - Math.sqrt(b[2])) ** 2;
  const byLight = [...seenAt].sort((a, b) => light(a.c) - light(b.c)), grey: RGB = [0.2, 0.2, 0.2];
  let one: RGB = byLight[Math.floor(byLight.length * 0.2)]?.c ?? grey, two: RGB = byLight[Math.floor(byLight.length * 0.8)]?.c ?? grey, edgeOne = 0, edgeTwo = 0, allOne = 0, allTwo = 0;
  for (let round = 0; round < 10; round += 1) {
    const sum = [[0, 0, 0, 0], [0, 0, 0, 0]];
    edgeOne = 0; edgeTwo = 0; allOne = 0; allTwo = 0;
    for (const { c, edge } of seenAt) { const k = far(c, one) <= far(c, two) ? 0 : 1, m = sum[k] ?? []; for (let q = 0; q < 3; q += 1) m[q] = (m[q] ?? 0) + (c[q] ?? 0); m[3] = (m[3] ?? 0) + 1; if (k === 0) { allOne += 1; if (edge) edgeOne += 1; } else { allTwo += 1; if (edge) edgeTwo += 1; } }
    const mean = (m: readonly number[] | undefined, was: RGB): RGB => (m && (m[3] ?? 0) > 0 ? [(m[0] ?? 0) / (m[3] ?? 1), (m[1] ?? 0) / (m[3] ?? 1), (m[2] ?? 0) / (m[3] ?? 1)] : was);
    one = mean(sum[0], one); two = mean(sum[1], two);
  }
  const swap = edgeOne / Math.max(1, allOne) > edgeTwo / Math.max(1, allTwo);
  return { first: swap ? two : one, second: swap ? one : two, rough: looks.rough, metal: looks.metal };
}
