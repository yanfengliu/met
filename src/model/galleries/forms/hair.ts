/**
 * Hair, beards and what is worn on a sculpted head (./head.ts), in the head's own millimetres: shells that stand off the skull and close against the skin at
 * the hairline, their locks cut into them as a carver cuts them, and pieces turned or bent and set on. Worker-safe.
 */
import { I3, mix, noise, norm, rotX, rotY, rotZ, smooth, sub } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast, Paint, Turned } from './cast.js';
import { hairline, SKULL, surfaceOf } from './head.js';
import type { HeadSpec } from './head.js';

export type Hair = 'none' | 'snail' | 'smooth' | 'topknot' | 'waves' | 'short' | 'locks' | 'chignon' | 'wig' | 'nemes' | 'long' | 'veil' | 'hood' | 'peruke' | 'curls' | 'rows' | 'crest' | 'beads';
export type Worn = 'diadem' | 'mukuta' | 'crown' | 'polos' | 'flame' | 'white' | 'double' | 'disc' | 'wreath' | 'band' | 'cap' | 'helmet' | 'turban' | 'mitre' | 'tricorne' | 'phrygian' | 'kabuto' | 'horns' | 'plume';

type Relief = (i: number, j: number, u: number, turn: number) => number;
interface Cap {
  readonly rows: number;
  readonly cols: number;
  readonly thick: number;
  readonly high?: number;
  readonly low?: number;
  readonly relief?: Relief;
  readonly shade?: Relief;
  /** Moves the hairline: locks of a fringe. */
  readonly edge?: (turn: number) => number;
  /** Stands farther off the skull there. */
  readonly full?: (u: number, turn: number) => number;
  readonly bumps?: boolean;
}
const TAU = 2 * Math.PI;

/** A shell of hair over the skull, from the crown to the hairline. */
function cap(cast: Cast, s: HeadSpec, o: Cap): void {
  const at = surfaceOf({ ...s, worn: 0 });
  cast.lattice(o.rows, o.cols, (i, j) => {
    const turn = ((j / o.cols) % 1 + 1) % 1, u = i / (o.rows - 1), row = (hairline(turn, o.high ?? 0, o.low ?? 0) + (o.edge?.(turn) ?? 0)) * u ** 0.86;
    const p = at(row, turn), d = norm(sub(p, SKULL)), t = u > 0.999 ? -2.5 : (o.thick * (o.full?.(u, turn) ?? 1) + (o.relief?.(i, j, u, turn) ?? 0)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.72) / 0.28) ** 2.6));
    return [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
  }, { wrap: true, down: true, bumps: o.bumps === true, shade: (i, j) => o.shade?.(i, j, i / (o.rows - 1), j / o.cols) ?? 1 });
}

/** Bumps at every second crossing of a grid's lines: a Buddha's curls. */
const snails = (high: number): Relief => (i, j) => high * Math.cos(Math.PI * i) * Math.cos(Math.PI * j);
/** Strands from the crown to the hairline, `n` round the head, waving `w` strands to each side `m` times. */
const strands = (n: number, high: number, w: number, m: number, seed: number): Relief => (_, __, u, turn) =>
  high * Math.sin(TAU * (n * turn + w * Math.sin(TAU * m * u + 5 * turn + seed) + 0.5 * noise(turn * 9 + seed, u * 2))) * smooth(0.04, 0.3, u);
const dark = (r: Relief, high: number, deep: number): Relief => (i, j, u, turn) => 1 - deep * (0.5 - 0.5 * Math.max(-1, Math.min(1, r(i, j, u, turn) / high)));

/** A cloth or a mass of hair that hangs round the head and is open in front. Each station: height, half width, front and back, and the half angle left open, degrees. */
type Hang = readonly (readonly [y: number, w: number, front: number, back: number, open: number])[];
function mantle(cast: Cast, stations: Hang, rows: number, cols: number, fold: (a: number, t: number, i: number, j: number) => number, shade?: (a: number, t: number) => number): void {
  const at = (t: number, k: 0 | 1 | 2 | 3 | 4): number => {
    const x = t * (stations.length - 1), n = Math.min(stations.length - 2, Math.floor(x)), f = x - n, v = (m: number): number => stations[Math.min(stations.length - 1, Math.max(0, m))]?.[k] ?? 0;
    const a = v(n), b = v(n + 1), p = (b - v(n - 1)) / 2, q = (v(n + 2) - a) / 2;
    return a + f * (p + f * (3 * (b - a) - 2 * p - q + f * (2 * (a - b) + p + q)));
  };
  cast.lattice(rows, cols, (i, j) => {
    const t = i / (rows - 1), open = (at(t, 4) * Math.PI) / 180, last = cols - 1;
    // The outermost columns turn in, so that the edge shows its thickness.
    const inward = Math.max(0, 1 - Math.min(j, last - j)), a = Math.PI + (Math.PI - open) * (2 * Math.min(1, Math.max(0, (j - 1) / (last - 2))) - 1), c = Math.cos(a), front = at(t, 2), back = at(t, 3);
    const r = 1 - 0.16 * inward, f = inward > 0 ? 0 : fold(a, t, i, j), w = at(t, 1) + f, z = (front + back) / 2 + ((front - back) / 2 + (c > 0 ? f : -f)) * c * r;
    return [w * r * Math.sin(a), at(t, 0) + f * 0.2, z];
  }, { down: true, lined: 2, shade: (i, j) => (j === 0 || j === cols - 1 ? 0.6 : shade?.(Math.PI + Math.PI * ((2 * j) / (cols - 1) - 1), i / (rows - 1)) ?? 1) });
}

const WIG: Hang = [[121, 4, -18, -26, 0], [116, 48, 42, -72, 0], [98, 80, 74, -108, 0], [74, 92, 88, -122, 0], [50, 97, 92, -128, 0], [42, 99, 90, -129, 46], [8, 102, 72, -128, 58], [-40, 104, 56, -122, 62], [-90, 104, 50, -112, 62], [-150, 102, 48, -100, 60]];
const NEMES: Hang = [[122, 5, -14, -26, 0], [117, 52, 48, -72, 0], [100, 80, 78, -108, 0], [74, 94, 90, -124, 0], [62, 98, 92, -127, 0], [54, 102, 88, -128, 44], [16, 118, 60, -128, 58], [-40, 134, 34, -118, 66], [-100, 140, 20, -104, 70], [-160, 134, 14, -92, 72]];
const VEIL: Hang = [[127, 5, -14, -28, 0], [121, 52, 42, -80, 0], [104, 78, 74, -112, 0], [82, 90, 88, -130, 0], [70, 94, 88, -134, 30], [40, 100, 72, -140, 50], [-10, 106, 54, -143, 58], [-70, 112, 50, -134, 56], [-140, 140, 70, -126, 44], [-210, 178, 88, -128, 34]];
const LONG: Hang = [[120, 4, -18, -26, 0], [114, 48, 40, -74, 0], [96, 74, 72, -106, 0], [78, 84, 84, -120, 0], [68, 88, 82, -124, 30], [40, 92, 62, -126, 54], [-6, 95, 42, -120, 65], [-62, 94, 34, -112, 68], [-120, 98, 40, -108, 64], [-180, 104, 48, -112, 58]];
const BEADS: Hang = [[120, 4, -18, -26, 0], [114, 48, 42, -74, 0], [96, 76, 76, -108, 0], [78, 86, 88, -122, 0], [60, 90, 84, -128, 42], [30, 93, 30, -130, 62], [-20, 94, 0, -126, 74], [-80, 93, -16, -126, 76], [-140, 95, -36, -144, 78], [-215, 92, -66, -176, 80], [-290, 84, -84, -190, 82]];

/** Turns an outline given in millimetres about the axis through (0, y, z). */
const turned = (cast: Cast, o: V3, outline: Turned, sides: number, tilt = 0): void => { cast.put(o, rotX(tilt), 1, () => { cast.turn(outline, sides); }); };

/** Puts hair on a head. `fine` is for a head as large as life. */
export function hair(cast: Cast, s: HeadSpec, kind: Hair, paint: Paint, fine: boolean): void {
  const cols = fine ? 60 : cast.fine < 0.42 ? 20 : cast.fine < 0.75 ? 24 : 32, k = (s.seed % 97) / 9;
  const own = (o: Omit<Cap, 'cols'>): void => { cap(cast, s, { cols, ...o }); };
  cast.as(paint, () => {
    switch (kind) {
      case 'none': break;
      case 'smooth': own({ rows: 8, thick: 4 }); break;
      case 'snail': {
        const rows = fine ? 17 : 11;
        own({ rows, thick: 6, relief: snails(2.6), bumps: true, shade: (i, j) => (Math.cos(Math.PI * i) * Math.cos(Math.PI * j) > 0 ? 1 : 0.34) });
        // The bump of wisdom, in the same curls.
        const n = fine ? 22 : 14, m = fine ? 8 : 5;
        cast.lattice(m, n, (i, j) => {
          const a = (j / n) * TAU, b = (i / (m - 1)) * 1.75, r = 47 + snails(2.6)(i, j, 0, 0) * (i > 0.5 ? 1 : 0);
          return [r * Math.sin(b) * Math.sin(a), 100 + 0.92 * r * Math.cos(b), -26 + r * Math.sin(b) * Math.cos(a)];
        }, { wrap: true, down: true, bumps: true, shade: (i, j) => (Math.cos(Math.PI * i) * Math.cos(Math.PI * j) > 0 ? 1 : 0.34) });
        break;
      }
      case 'topknot': {
        const r = strands(fine ? 15 : 9, 2.6, 0.22, 1.2, k);
        own({ rows: fine ? 12 : 8, thick: 9, relief: r, shade: dark(r, 2.6, 0.45), full: (u) => 0.75 + 0.5 * Math.exp(-(((u - 0.86) / 0.14) ** 2)) });
        turned(cast, [0, 104, -24], [[26, 0], [21, 12], [34, 26], [39, 42], [31, 58], [15, 68], [0, 71]], fine ? 18 : 12, -6);
        cast.bar([[-20, 118, -4], [0, 121, 2], [20, 118, -4]], [5, 6, 5], 6);
        break;
      }
      case 'chignon': {
        const r = strands(fine ? 15 : 9, 2.4, 0.3, 1.6, k);
        own({ rows: fine ? 12 : 8, thick: 8, relief: r, shade: dark(r, 2.4, 0.45) });
        for (const [y, z, a, b] of [[112, -30, 38, 26], [140, -34, 30, 24], [160, -36, 17, 14]] as const) cast.ball([0, y, z], [a, b, a * 0.92], fine ? 16 : 10, 7);
        break;
      }
      case 'waves': {
        const r = strands(fine ? 15 : 9, 3, 0.55, 2.2, k);
        own({ rows: fine ? 14 : 9, thick: 11, relief: r, shade: dark(r, 3, 0.5), low: 5, full: (u, turn) => 0.5 + 0.7 * smooth(0.2, 0.8, u) * (0.75 + 0.25 * Math.cos(TAU * turn)) });
        cast.put([0, 0, -104], rotX(-104), 1, () => { cast.turn([[28, -26], [37, -12], [38, 4], [27, 18], [10, 25], [0, 26]], fine ? 16 : 10, { bend: (p, a, y) => [p[0] * (1 + 0.06 * Math.sin(5 * a + y * 0.1)), p[1], p[2] * (1 + 0.06 * Math.sin(5 * a + y * 0.1))] }); });
        break;
      }
      case 'short': case 'locks': {
        const deep = kind === 'locks' ? 5 : 2.2, n = kind === 'locks' ? (fine ? 14 : 9) : fine ? 17 : 11, r: Relief = (i, j, u, turn) => strands(n, deep, 0.5, 1.1, k)(i, j, u, turn) * (0.6 + 0.6 * Math.cos(TAU * (u * (kind === 'locks' ? 3.4 : 2.6) + noise(turn * 11, k)))) + deep * 0.6 * noise(turn * 23 + k, u * 7);
        own({ rows: fine ? 14 : 9, thick: kind === 'locks' ? 11 : 4.6, relief: r, shade: dark(r, deep, 0.66), high: (s.age ?? 0) > 0.7 ? 2.6 : 0, edge: (turn) => (kind === 'locks' ? 1.5 : 0.9) * Math.sin(TAU * n * turn + k) });
        break;
      }
      case 'curls': {
        const rows = fine ? 13 : 9;
        own({ rows, thick: 15, bumps: true, relief: (i, j) => 5.5 * Math.cos(Math.PI * i) * Math.cos(Math.PI * j) + 3 * noise(i * 0.7 + k, j * 0.7), shade: (i, j) => (Math.cos(Math.PI * i) * Math.cos(Math.PI * j) > 0 ? 1 : 0.52) });
        break;
      }
      case 'rows': {
        // Close rows of beads, as a Khmer or an African head has its hair.
        const rows = fine ? 15 : 10;
        own({ rows, thick: 5, relief: (i) => 1.7 * Math.cos(Math.PI * i), shade: (i) => (Math.cos(Math.PI * i) > 0 ? 1 : 0.6) });
        turned(cast, [0, 100, -26], [[34, 0], [36, 18], [28, 26], [30, 42], [20, 52], [21, 64], [8, 74], [0, 76]], fine ? 18 : 12, -4);
        break;
      }
      case 'crest': {
        own({ rows: 9, thick: 4, relief: (i) => 1.2 * Math.cos(Math.PI * i), shade: (i) => (Math.cos(Math.PI * i) > 0 ? 1 : 0.65) });
        cast.bar([[0, 96, 44], [0, 128, 18], [0, 136, -24], [0, 118, -72], [0, 70, -112]], [8, 17, 20, 18, 9], 10, { front: [1, 0, 0], flat: 1.5 });
        break;
      }
      case 'wig': {
        const n = fine ? 41 : 25;
        mantle(cast, WIG, fine ? 12 : 9, n, (_, t, __, j) => 2.4 * Math.cos(Math.PI * j) * smooth(0.02, 0.2, t));
        break;
      }
      case 'nemes': {
        mantle(cast, NEMES, fine ? 23 : 13, fine ? 25 : 17, (_, t, i) => 1.5 * Math.cos(Math.PI * i) * smooth(0.1, 0.3, t), (_, t) => (Math.cos(Math.PI * t * (fine ? 22 : 12)) > 0 ? 1 : 0.72));
        // The lappets on the breast, the queue behind and the band over the brow.
        for (const q of [-1, 1]) cast.stem([[q * 95, -26, -18], [q * 90, -84, -6], [q * 80, -146, 34], [q * 68, -222, 74]], [24, 33, 36, 30], 10, { flat: 0.2 });
        cast.bar([[0, -90, -112], [0, -170, -124]], [22, 14], 8);
        cast.bar([[-77, 50, 24], [-60, 60, 62], [0, 64, 90], [60, 60, 62], [77, 50, 24]], [6, 6, 6, 6, 6], 6, { front: [0, 1, 0], flat: 1.6 });
        cast.bar([[0, 62, 92], [0, 82, 101], [0, 97, 92]], [7, 11, 4], 7, { flat: 0.6 });
        break;
      }
      case 'long': mantle(cast, LONG, fine ? 14 : 9, fine ? 37 : 23, (a, t, _, j) => (2.6 * Math.cos(Math.PI * j) + 3 * Math.sin(4 * a + 9 * t + k)) * smooth(0.04, 0.35, t), (a, t) => 1 - 0.25 * (0.5 + 0.5 * Math.sin(16 * a + 6 * t))); break;
      // A kouros's: strings of beads down his back, parted from the brow.
      // Strings of beads side by side: every other column a string, every other row a bead of it.
      case 'beads': {
        const rows = fine ? 29 : 21, cols = fine ? 37 : 27, bead = (i: number, j: number): number => (0.5 + 0.5 * Math.cos(Math.PI * j)) * (0.6 + 0.4 * Math.cos(Math.PI * i));
        mantle(cast, BEADS, rows, cols, (_, t, i, j) => 9.5 * (bead(i, j) - 0.35) * smooth(0.12, 0.3, t), (a, t) => 1 - smooth(0.12, 0.3, t) * 0.55 * (1 - bead(t * (rows - 1), (a / TAU) * (cols - 1))));
        break;
      }
      case 'veil': case 'hood': {
        const wide = kind === 'hood' ? 1.08 : 1;
        mantle(cast, VEIL.map(([y, w, f, b, o]) => [y, w * wide, f + (kind === 'hood' ? 14 : 0), b, o * (kind === 'hood' ? 0.86 : 1)] as const), fine ? 15 : 10, fine ? 33 : 21, (a, t) => (5 * Math.sin(7 * a + k + 2 * t) + 3 * Math.sin(11 * a - k)) * smooth(0.25, 0.85, t));
        if (kind === 'veil') { const r = strands(11, 2, 0.4, 2, k); own({ rows: 8, thick: 5, relief: r, shade: dark(r, 2, 0.4) }); }
        break;
      }
      case 'peruke': {
        const r = strands(9, 2, 0.3, 1, k);
        own({ rows: fine ? 11 : 8, thick: 15, relief: r, shade: dark(r, 2, 0.25), high: 1.4, low: 9, full: (u, turn) => 1 + 0.5 * smooth(0.5, 0.95, u) * Math.sin(TAU * turn) ** 2 });
        for (const q of [-1, 1]) for (const [y, z] of [[4, -16], [-20, -22]] as const) cast.put([q * 84, y, z], rotX(90), 1, () => { cast.turn([[0, -27], [10, -26, 1], [14, -26], [14, 26, 1], [10, 26], [0, 27]], 10); });
        cast.bar([[0, -20, -112], [0, -60, -124], [0, -130, -120]], [20, 15, 9], 9);
        cast.box([-26, -52, -142], [26, -32, -122]);
        break;
      }
    }
  });
}

/** A beard: `long` millimetres below the chin, `curl` for rows of tight curls. */
export function beard(cast: Cast, s: HeadSpec, paint: Paint, long: number, curl: boolean, fine: boolean): void {
  // A pharaoh's is false: a plaited block tied on under the chin.
  if (s.look === 'egypt' || s.look === 'amarna') { cast.as(paint, () => { const n = 6 + 2 * Math.round(long / 8), r = 15 + 0.1 * long; cast.bar(Array.from({ length: n + 1 }, (_, i): V3 => [0, -96 - (16 + long * 4.4) * (i / n), 74 + 16 * Math.sin((i / n) * 1.5) ** 0.8]), Array.from({ length: n + 1 }, (_, i) => r * (1 + 0.24 * (i / n)) * (i % 2 === 0 ? 1 : 1.07)), 8, { flat: 0.55 }); }); return; }
  const at = surfaceOf({ ...s, worn: 0 }), crowd = cast.fine < 0.75, cols = fine ? 25 : crowd ? 11 : 15, rows = fine ? 16 : crowd ? 8 : 11, k = (s.seed % 89) / 7;
  cast.as(paint, () => {
    cast.lattice(rows, cols, (i, j) => {
      const v = i / (rows - 1), turn = 0.215 * ((2 * j) / (cols - 1) - 1), side = Math.abs(turn) / 0.215, row = mix(mix(36.4, 28, smooth(0.55, 1, side)), 55, v);
      const p = at(Math.min(row, 55), (turn + 1) % 1), y = p[1];
      // Bare lips, and a moustache over them.
      const lips = Math.exp(-((turn / 0.062) ** 4) - ((y + 70) / 8.5) ** 4), rim = Math.min(1, 5 * v, 5 * (1 - side));
      const wave = curl ? Math.cos(Math.PI * i) * Math.cos(Math.PI * j) * 2.6 : 2.4 * Math.sin(TAU * (9 * turn / 0.43 + 0.3 * Math.sin(6 * v + k)));
      const t = -1.6 + rim * (8 + wave + 5 * smooth(0.35, 0.9, v) * (1 - side)) - 13 * lips, d = norm([p[0], 0.3 * (p[1] + 40), p[2] + 20]), hang = long * smooth(0.5, 1, v) * (1 - side * side) ** 0.6;
      return [p[0] + d[0] * t, p[1] + d[1] * t - hang, p[2] + d[2] * t + 0.12 * hang];
    }, { down: true, shade: (i, j) => (curl ? (Math.cos(Math.PI * i) * Math.cos(Math.PI * j) > 0 ? 1 : 0.6) : 0.72 + 0.28 * Math.cos(Math.PI * j)) });
  });
}

/** A leaf or a flame standing on its foot at `o`, turned by `m`: `h` high, `w` wide, its point drawn over. */
export function leaf(cast: Cast, o: V3, turn: number, lean: number, w: number, h: number, thick: number): void {
  cast.put(o, rotY(turn), 1, () => {
    cast.put([0, 0, 0], rotX(lean), 1, () => {
      cast.bar([[0, 0, 0], [0, 0.3 * h, 0.02 * h], [0, 0.62 * h, 0.04 * h], [0, h, 0]], [0.36 * w, 0.52 * w, 0.4 * w, 0.03 * w], 6, { flat: thick / w });
    });
  });
}

/** Sets a crown, a helmet or a wreath on the head. */
export function wear(cast: Cast, worn: Worn, paint: Paint, fine: boolean): void {
  const n = fine ? 28 : 18;
  /** A band round the head from one height to another, following the skull. */
  const ring = (outline: Turned, tilt = 4): void => { cast.put([0, 0, -20], rotX(tilt), [0.8, 1, 1], () => { cast.turn(outline, n); }); };
  cast.as(paint, () => {
    switch (worn) {
      case 'band': ring([[95, 56], [100, 58], [101, 68], [95, 71]]); break;
      case 'diadem':
        ring([[93, 56], [101, 58, 1], [103, 66], [101, 73, 1], [92, 76]]);
        for (const [a, h, w] of [[0, 62, 46], [38, 48, 38], [-38, 48, 38], [78, 40, 32], [-78, 40, 32]] as const) { const t = (a * Math.PI) / 180; leaf(cast, [80 * Math.sin(t), 68, -20 + 100 * Math.cos(t)], a, -8, w, h, 7); cast.ball([82 * Math.sin(t), 84, -18 + 103 * Math.cos(t)], [6, 7, 5], 7, 5); }
        for (const q of [-1, 1]) cast.bar([[q * 80, 62, -26], [q * 94, 30, -30], [q * 92, -30, -26], [q * 100, -80, -20]], [6, 7, 6, 3], 5);
        break;
      case 'mukuta':
        ring([[92, 54], [101, 56, 1], [103, 66], [98, 74, 1], [90, 78], [84, 92, 1], [88, 96], [80, 116, 1], [70, 118], [74, 124, 1], [62, 146, 1], [54, 148], [57, 154, 1], [44, 176, 1], [36, 178], [38, 184], [22, 204, 1], [14, 208], [17, 216], [8, 228], [0, 232]]);
        leaf(cast, [0, 66, 80], 0, -10, 44, 74, 8);
        for (const q of [-1, 1]) { leaf(cast, [q * 58, 64, 44], q * 52, -8, 34, 52, 8); cast.ball([q * 84, 40, -30], [9, 20, 16], 9, 6); }
        break;
      case 'crown':
        ring([[92, 60], [99, 60, 1], [101, 64], [98, 68], [98, 80], [101, 84], [98, 88, 1], [92, 88]]);
        for (let i = 0; i < 8; i += 1) { const a = i * 45, t = (a * Math.PI) / 180; leaf(cast, [77 * Math.sin(t), 84, -20 + 97 * Math.cos(t)], a, 4, i % 2 ? 18 : 34, i % 2 ? 22 : 42, 6); }
        break;
      case 'polos': ring([[90, 58], [98, 60], [101, 90], [108, 128, 1], [100, 130, 1], [40, 126], [0, 126]]); break;
      case 'flame': turned(cast, [0, 138, -28], [[20, 0], [24, 8, 1], [15, 14], [22, 30], [19, 46], [8, 74], [0, 92]], 10); break;
      case 'white': turned(cast, [0, 0, -22], [[90, 52], [97, 60], [93, 100], [80, 150], [58, 196], [33, 228], [26, 240], [36, 254], [37, 266], [24, 280], [0, 284]], n, -5); break;
      case 'double':
        turned(cast, [0, 0, -22], [[92, 54], [99, 58], [106, 120], [112, 150, 1], [102, 150, 1], [78, 140]], n, -5);
        turned(cast, [0, 0, -26], [[84, 120], [78, 150], [58, 196], [33, 228], [26, 240], [36, 254], [36, 266], [22, 280], [0, 284]], n, -5);
        cast.box([-40, 140, -122], [40, 262, -104]);
        break;
      case 'disc':
        turned(cast, [0, 110, -24], [[36, 0], [42, 6], [42, 22, 1], [30, 24], [0, 24]], 14);
        cast.put([0, 206, -20], rotX(90), 1, () => { cast.turn([[0, -9], [54, -8], [62, 0], [54, 8], [0, 9]], n); });
        for (const q of [-1, 1]) cast.bar([[q * 16, 132, -22], [q * 56, 150, -22], [q * 78, 196, -22], [q * 72, 246, -22], [q * 58, 280, -22]], [9, 10, 9, 6, 2], 8);
        break;
      case 'wreath':
        for (let i = 0; i < 22; i += 1) { const t = ((i + 0.5) / 22) * TAU, side = Math.sin(t) > 0 ? 1 : -1; cast.put([84 * Math.sin(t), 72 + 8 * Math.cos(t), -20 + 101 * Math.cos(t)], rotY((t * 180) / Math.PI + side * 62), 1, () => { cast.bar([[0, -4, 0], [side * -10, 6, 7], [side * -30, 14, 3]], [3, 11, 1], 5, { flat: 0.4 }); }); }
        break;
      case 'cap': ring([[90, 48], [99, 50], [103, 58, 1], [97, 60], [92, 84], [72, 112], [40, 128], [0, 132]]); break;
      case 'turban':
        for (const [y, r, t] of [[58, 91, 16], [78, 89, 17], [96, 76, 16], [111, 54, 14]] as const) cast.put([0, y, -20], rotZ(y % 7 - 3), [0.84, 1, 1], () => { cast.turn([[r - t, -t * 0.7], [r + t * 0.5, -t * 0.7], [r + t, 0], [r + t * 0.5, t * 0.7], [r - t, t * 0.8]], n); });
        cast.ball([0, 118, -20], [40, 18, 40], 14, 6);
        break;
      case 'helmet': {
        ring([[96, 40], [104, 42, 1], [104, 52], [100, 60], [99, 84], [80, 112], [44, 130], [0, 136]], -2);
        for (const q of [-1, 1]) cast.bar([[q * 82, 42, 6], [q * 78, -20, 20], [q * 56, -70, 40]], [20, 24, 9], 8, { front: [q, 0, 0.2], flat: 0.3 });
        cast.bar([[0, 84, 82], [0, 150, 58], [0, 178, -10], [0, 150, -84], [0, 76, -124], [0, 10, -132]], [7, 26, 34, 32, 24, 14], 8, { front: [1, 0, 0], flat: 2.4 });
        break;
      }
      case 'mitre':
        ring([[92, 52], [100, 54, 1], [101, 68, 1], [97, 70]]);
        for (const q of [-1, 1]) cast.put([0, 62, -20 + q * 46], rotX(q * 10), 1, () => { cast.bar([[0, 0, 0], [0, 60, 0], [0, 140, -q * 24], [0, 176, -q * 34]], [78, 86, 44, 3], 10, { flat: 0.42 }); });
        break;
      case 'tricorne':
        cast.put([0, 74, -20], I3, 1, () => { cast.turn([[70, -10], [82, -8], [78, 26], [60, 50], [0, 56]], n); cast.turn([[70, -8], [132, 2], [134, 8, 1], [70, 2]], n, { bend: (p, a) => { const up = 26 + 30 * Math.cos(1.5 * a) ** 4, r = Math.hypot(p[0], p[2]), t = Math.max(0, (r - 76) / 58); return [p[0] * (1 - 0.22 * t), p[1] + up * t, p[2] * (1 - 0.22 * t)]; } }); });
        break;
      case 'kabuto':
        ring([[100, 44], [106, 48, 1], [104, 58], [101, 84], [84, 114], [50, 134], [0, 142]], 0);
        for (const [y, r] of [[34, 112], [14, 124], [-8, 136], [-32, 146]] as const) cast.put([0, y, -22], I3, 1, () => { cast.turn([[r, -14], [r * 0.93, 12, 1]], n, { from: 1.08, to: 5.2 }); cast.turn([[r * 0.9, 12], [r * 0.97, -14, 1]], n, { from: 1.08, to: 5.2 }); });
        cast.bar([[0, 60, 78], [0, 52, 104], [0, 46, 122]], [84, 80, 62], 10, { front: [0, 1, 0], flat: 0.1 });
        for (const q of [-1, 1]) cast.bar([[q * 14, 76, 92], [q * 62, 118, 106], [q * 84, 184, 100], [q * 70, 238, 92]], [8, 13, 10, 2], 6, { flat: 0.3 });
        break;
      case 'horns': for (const q of [-1, 1]) cast.bar([[q * 46, 78, 10], [q * 74, 118, 6], [q * 70, 166, 2], [q * 44, 200, 0]], [17, 14, 9, 2], 9); break;
      case 'plume': ring([[93, 56], [101, 58, 1], [102, 68, 1], [92, 72]]); for (const [a, h] of [[0, 190], [-12, 170], [12, 170]] as const) cast.put([0, 60, -96], rotZ(a), 1, () => { cast.bar([[0, 0, 0], [0, h * 0.5, 4], [0, h, -10]], [12, 26, 5], 7, { flat: 0.2 }); }); break;
      case 'phrygian': cast.put([0, 0, -20], I3, [0.86, 1, 1], () => { cast.bar([[0, 48, 4], [0, 88, 2], [0, 124, 8], [0, 146, 38], [0, 132, 66]], [98, 90, 60, 34, 14], n); }); break;
    }
  });
}
