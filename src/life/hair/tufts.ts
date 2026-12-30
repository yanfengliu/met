/** A few locks lift out of the combed hair. Their tapered edges separate at the temples and at the ends, where a single surface reads as a solid cutout. */
import { chart } from '../draw/atlas.js';
import type { Rect } from '../draw/atlas.js';
import { SLOT } from '../draw/mesh.js';
import type { MeshBuilder } from '../draw/mesh.js';
import { B } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import { rigid } from '../rig/weights.js';
import { field, step } from './locks.js';
import type { Shell } from './shell.js';

interface Web {
  readonly points: Float64Array;
  readonly normals: Float64Array;
  readonly across: number;
  readonly length: number;
}

const add = (a: V3, b: V3, t: number): V3 => [a[0] + t * b[0], a[1] + t * b[1], a[2] + t * b[2]];

function unit(x: number, y: number, z: number): V3 {
  const inv = 1 / (Math.hypot(x, y, z) || 1);
  return [x * inv, y * inv, z * inv];
}

interface Lock {
  /** Turn on the shell and first and last rows, as fractions. */
  at: number;
  start: number;
  end: number;
  /** Millimetres across and above the surface, and sweep across the neighbouring locks. */
  width: number;
  high: number;
  sweep: number;
  /** Narrow groups that taper late over the forehead. */
  fine?: boolean;
}

/** Only on the nearest heads. Read the actual woven surface, including where the coat supports it. */
export function tufts(out: MeshBuilder, shell: Shell, web: Web, seed: number, k: number, layer: number, rect: Rect): void {
  const { rows, cols, locks } = shell, { points, normals, across } = web;
  const open = shell.open === true, head = rigid(B.head);
  // Under a hat there is no room for a raised lock.
  const sparse = shell.bald !== undefined, fitted = locks.fitted !== undefined;
  if (locks.curl !== undefined || (!sparse && !fitted && shell.rough <= 1) || (shell.pole === undefined && !open)) return;

  /** Interpolate on the fitted hair, including between rows where a lock ends. */
  const read = (a: Float64Array, row: number, column: number): V3 => {
    const j = Math.floor(column), t = column - j, first = Math.floor(row), f = row - first;
    const l = 3 * (first * across + j), r = 3 * (first * across + (j + 1) % across);
    const mix = (i: number): number => (a[l + i] ?? 0) * (1 - t) + (a[r + i] ?? 0) * t;
    const at = (i: number): number => f === 0 ? mix(i) : (1 - f) * mix(i) + f * mix(i + 3 * across);
    return [at(0), at(1), at(2)];
  };
  const drift = (sweep: number, t: number): number => sweep * (0.76 * Math.sin(t * Math.PI) + 0.72 * t) / 550;
  const fringe = locks.edge !== undefined && locks.edge < 1;
  let serial = 0;
  const draw = ({ at, start, end, width, high, sweep, fine = false }: Lock): void => {
    const hanging = open && start > 0;
    const startRow = Math.round(start * rows), endRow = hanging || fine || (fringe && Math.abs(at) < 0.19) ? end * rows : Math.round(end * rows);
    const steps = Math.abs(Math.round(endRow) - startRow);
    if (steps < 2) return;
    const root = open ? at + 0.5 : at < 0 ? at + 1 : at;
    // Follow an uninterrupted group of fibres beside the root. Only the base layer uses the frayed edge of the sheet.
    const lean = field(seed + 32, serial++, 1, 87) - 0.5;
    // The receding locks turn up and back, from a band above the ear.
    // Sample the solid part there even for a tip beyond the band.
    const temple = Math.max(0.319 + 0.016 * lean, Math.abs(at));
    // Turn back into the dense hair at the sides of the sheet, so the
    // finest locks still pick up distinct colours along their lengths.
    const lane = root + 0.018 * lean;
    const solid = lane < 0.044 ? 0.044 + 0.68 * (0.044 - lane) : lane > 0.956 ? 0.956 - 0.68 * (lane - 0.956) : lane;
    const strand = sparse ? (at > 0 ? temple : 1 - temple) : solid;
    const middle: V3[] = [], facing: V3[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, u = root + drift(sweep, t);
      const col = cols * (open ? Math.max(0.001, Math.min(0.999, u)) : u - Math.floor(u));
      const r = startRow + i * ((endRow - startRow) / steps);
      const p = read(points, r, col), n = unit(...read(normals, r, col));
      // Bury the first row in the hair. Let a short wisp rejoin it and the lower layer hang free.
      const lift = high * Math.sin(Math.PI * t * (hanging ? 0.9 : end > 0.9 ? 0.78 : 1)) - 0.7 * (1 - step(0, 0.35, t));
      middle.push(add(p, n, lift * k));
      facing.push(n);
    }
    // Round the turn over the brow. Keep the buried root and the free tip fixed.
    for (let round = 0; round < (start === 0 && Math.abs(at) >= 0.4 ? 3 : 1); round++) {
      const copy = middle.slice();
      for (let i = 1; i < steps; i++) {
        const a = copy[i - 1], b = copy[i], c = copy[i + 1];
        if (a && b && c) middle[i] = [
          0.5 * b[0] + 0.25 * (a[0] + c[0]), 0.5 * b[1] + 0.25 * (a[1] + c[1]), 0.5 * b[2] + 0.25 * (a[2] + c[2]),
        ];
      }
    }
    for (let i = 0; i <= steps; i++) {
      const p = middle[i], n = facing[i];
      if (!p || !n) continue;
      const a = middle[i - 1] ?? p, b = middle[i + 1] ?? p;
      const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
      const side = unit(n[1] * z - n[2] * y, n[2] * x - n[0] * z, n[0] * y - n[1] * x);
      // Keep a narrow group together almost to its end. Tapering the
      // whole lower half leaves isolated dots where it crosses a bright brow.
      const t = i / steps, tip = fine ? 0.875 * step(0.63, 1, t) : 0.93 * step(0.42, 1, t);
      const wide = width * (0.07 + 0.93 * step(0, 0.4, t)) * (1 - tip);
      const sampleEnd = fine && fitted ? 0.899 : 0.85;
      const v = sparse ? 0.708 - 0.046 * t : start + (Math.min(sampleEnd, end) - start) * t;
      for (const e of [-1, 1]) {
        const edge = add(add(p, side, e * k * wide * 0.5), n, e * k * wide * lean * 0.18);
        const uv = chart(rect, 1, 1, v, strand + e * width / 1050);
        out.vertex(edge, n, shell.hold?.(edge) ?? head, SLOT.hair, layer, uv, 0.97 + e * 0.09 * lean + 0.03 * t, 1);
      }
      if (i === 0) continue;
      const d = out.count - 1;
      out.triangle(d - 3, d - 1, d - 2);
      out.triangle(d - 2, d - 1, d);
    }
  };

  const noise = (i: number, j: number): number => field(seed + 17, i, j, 73);
  if (sparse && shell.thin !== undefined) {
    // Short locks grow out of the dense hair above the ear, sweep towards
    // the bare scalp, and settle against the skin. Follow the cut on each
    // side to keep the lifted ends attached to their own roots.
    for (const side of [-1, 1]) for (let i = 0; i < 23; i++) {
      const j = i + (side > 0 ? 0 : 23), at = side * (0.269 + 0.006 * (i + noise(j, 1)));
      let lo = 0, hi = 1;
      for (let r = 0; r < 8; r++) {
        const v = (lo + hi) / 2;
        if (shell.thin(v, at) < 0.5) lo = v;
        else hi = v;
      }
      draw({
        at, start: hi + 0.065, end: hi - 0.038 - 0.047 * noise(j, 2),
        width: 0.72 + 1.16 * noise(j, 3), high: 1.76 + 0.86 * noise(j, 4),
        sweep: side * (12 * noise(j, 5) - 6.8 + 3.8 * step(0.29, 0.35, Math.abs(at))),
      });
    }
    return;
  }
  // A small strip of loose hair follows each visible cut, with room
  // for the shader's single hairs to change direction across the locks.
  // Keep them close to the surface at both ends so none float below it.
  const tips = (first: number, last: number, salt: number): void => {
    const over = Math.ceil((last - first) * cols), down = open ? 5 : 6;
    const width = open ? 0.62 : 0.86, origin = (1 - width) * noise(salt, 9);
    const span = (open ? 39 : fitted ? 28 : 44) / web.length;
    for (let j = 0; j <= over; j++) {
      const u = j / over, at = first + (last - first) * u;
      const bend = (field(seed + salt, 5 * u, 0.6, 7) - 0.5) * 0.01;
      const edge = (locks.end?.(at) ?? 1) - (locks.fringe?.(at) ?? 1) * locks.fray * (0.38 + 0.16 * noise(j, salt)) / web.length;
      const rise = (open ? 1.2 : 0.68) + 0.67 * noise(j, salt + 1);
      for (let i = 0; i <= down; i++) {
        const t = i / down, bow = Math.sin(Math.PI * t), turn = at + bow * bend;
        // A tiny negative turn can round up to exactly one, the next row.
        const col = cols * (open ? turn + 0.5 : (turn + 1) % 1);
        const row = Math.max(0, edge - (1 - t) * span) * rows;
        const n = unit(...read(normals, row, col));
        const off = rise * bow + 0.28 * t - 0.22 * (1 - t);
        const p = add(read(points, row, col), n, off * k);
        const current = out.vertex(p, n, shell.hold?.(p) ?? head, SLOT.hair, layer, [origin + width * u, 0.14 + 0.78 * t], 1, 5);
        if (i === 0 || j === 0) continue;
        const a = current - down - 2;
        out.triangle(a, a + 1, current - 1);
        out.triangle(current - 1, a + 1, current);
      }
    }
  };
  if (open) {
    tips(-0.458, -0.281, 46);
    tips(0.281, 0.458, 52);
  } else if (fringe || fitted) tips(-0.203, 0.203, 57);
  if (open) {
    const row = Math.min(0.3, 95 / web.length);
    // Wider row spacing on long hair pulls the smoothed crown locks into the scalp.
    const rise = 0.8 * step(10, 13, web.length / rows);
    for (const side of [-1, 1]) {
      // Fine and broad locks sweep out from the part and over each temple.
      for (let i = 0; i < 10; i++) {
        const j = i + (side > 0 ? 0 : 10), front = i > 6, fine = i % 3 === 1;
        const at = front ? 0.422 + 0.017 * (i - 7) : 0.118 + 0.045 * (i + noise(j, 1));
        draw({
          at: side * at, start: 0, end: row * (0.88 + noise(j, 2) * 0.24),
          width: (fine ? 1.35 : front ? 4 : 6.2) * (0.58 + 0.68 * noise(j, 3)), high: 2.05 + rise + 1.12 * noise(j, 4),
          sweep: side * (front ? 4 : -15 + 21 * noise(j, 5)),
        });
      }
      // A few finer locks reach the sparse hair at the very front.
      // Longer ones tuck under the next lock as it rounds the temple.
      for (let i = 0; i < 5; i++) {
        const j = i + (side > 0 ? 40 : 45);
        draw({
          at: side * (0.458 + 0.0041 * (i + noise(j, 1))), start: 0, end: (7.3 + 1.1 * noise(j, 2)) / rows,
          width: 0.45 + 0.77 * noise(j, 3), high: 1.9 + 1.35 * rise + 0.87 * noise(j, 4),
          sweep: side * (1.2 + 6.8 * noise(j, 5)),
        });
      }
      // A bob follows the ear closely. Only once the locks reach the
      // shoulders is there room for them to hang away from one another.
      const room = step(275, 390, web.length);
      for (let i = 0; i < 8; i++) {
        const j = i + (side > 0 ? 20 : 28);
        const at = side * (i === 7 ? 0.46 : 0.015 + 0.061 * (i + noise(j, 1))), sweep = (17 + 7 * room) * (noise(j, 6) - 0.5);
        // The mesh reaches below the visible cut. Meet the frayed edge where the tip
        // lands after its sweep so the lock stays over hair as the view moves away.
        const cut = locks.end?.(at + drift(sweep, 1)) ?? 1;
        const end = cut - (0.55 + 0.18 * noise(j, 3)) * locks.fray / web.length;
        draw({
          at, start: 0.51 + noise(j, 2) * 0.15, end, sweep,
          width: (3.5 + 11 * noise(j, 4)) * (0.55 + 0.45 * room), high: (3 + 4.8 * noise(j, 5)) * (0.42 + 0.58 * room),
        });
      }
    }
  } else {
    // At the edge of a crop or a tightly tied style the fine hair
    // stands up only a millimetre or two. Let some groups grow a little
    // farther down the forehead. Leave the clipped edge above each ear.
    if (fitted) {
      const crop = locks.fitted === 'crop';
      for (const side of [-1, 1]) for (let i = 0; i < 18; i++) {
        const j = i + (side > 0 ? 21 : 39), at = side * (i + noise(j, 1)) / 79;
        const sweep = side * (noise(j, 2) - 0.4) * (crop ? 5 : 10);
        const land = at + drift(sweep, 1), cut = locks.end?.(land) ?? 1;
        const tip = (0.1 + 0.29 * noise(j, 4)) * locks.fray * (locks.fringe?.(land) ?? 1);
        draw({
          at, sweep, fine: true, start: (crop ? 0.78 : 0.73) + 0.055 * noise(j, 3), end: cut - tip / web.length,
          width: 0.82 + 0.81 * noise(j, 5), high: (crop ? 1.16 : 1.47) + 0.78 * noise(j, 6),
        });
      }
      if (crop) return;
    }
    for (let i = 0; i < 20; i++) {
      const at = (i + noise(i, 1) - 10) / 33;
      const flush = locks.edge === 1;
      const trim = fringe && Math.abs(at) < 0.19 ? 0.54 * locks.fray * (locks.fringe?.(at) ?? 1) / web.length : 0;
      draw({
        at, start: 0.35 + noise(i, 2) * 0.27, end: (locks.end?.(at) ?? 1) - trim - (flush ? 0.055 : 0.005) - 0.05 * noise(i, 3),
        width: 0.96 + 4.45 * noise(i, 4), high: (1.55 + 2.2 * noise(i, 5)) * (flush ? 0.77 : 1), sweep: (noise(i, 6) - 0.58) * 24,
      });
    }
    // Small groups slip past the cut. Most strands rejoin the lock
    // within a few millimetres. A finer one may cross its neighbours.
    if (fringe) for (let i = 0; i < 29; i++) {
      const j = 36 + i, group = (i + noise(j, 1) - 14.5) / 88;
      const sway = 14 * (noise(j, 2) - 0.5);
      for (let strand = 0; strand < 2; strand++) {
        const k = j + strand * 29;
        const at = group + strand * (noise(k, 3) - 0.5) * 0.012;
        const sweep = sway + (noise(k, 4) - 0.5) * (strand === 1 ? 9 : 4);
        const land = at + drift(sweep, 1);
        const length = locks.fray * (locks.fringe?.(land) ?? 1);
        const spare = (strand === 1 ? 0.12 + 0.18 * noise(k, 5) : 0.22 + 0.21 * noise(k, 5)) * length;
        draw({
          at, sweep, fine: true, start: 0.69 + 0.1 * noise(k, 6), end: Math.min(1, (locks.end?.(land) ?? 1) - spare / web.length),
          width: (strand === 1 ? 0.93 : 1.61) * (0.82 + 0.43 * noise(k, 7)), high: 1.74 + 1.16 * noise(k, 8),
        });
      }
    }
  }
}
