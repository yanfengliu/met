/**
 * Raised letters and ribs laid on a plate (35739's peytral, DT271714): each a cord of steel along strokes given in the plate's own (v, u)
 * coordinates, standing a little off its surface.
 */
import { span } from './curve.js';
import { ringPoint } from './loft.js';
import type { Loft } from './loft.js';
import type { Sculpt } from './sculpt.js';
import type { Vector3 } from './vec.js';
import type { Surface } from './chart.js';
import { bar } from './inlay.js';

type Stroke = readonly (readonly [number, number])[];

/** A round arc in a glyph's box, from angle `a0` to `a1` (radians, counter-clockwise from +x), as a stroke of `n` segments. */
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 10): Stroke =>
  span(a0, a1, n + 1).map((a) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as const);

/** The glyphs the photograph shows, in a box 0.6 wide and 1 tall, as strokes (a cord's letters). */
export const GLYPHS: Readonly<Record<string, readonly Stroke[]>> = {
  K: [[[0, 0], [0, 1]], [[0.55, 1], [0, 0.42]], [[0.16, 0.58], [0.58, 0]]],
  '4': [[[0.42, 0], [0.42, 1], [0, 0.32], [0.6, 0.32]]],
  '8': [arc(0.3, 0.76, 0.22, 0.22, -Math.PI / 2, 1.5 * Math.PI, 14), arc(0.3, 0.27, 0.28, 0.27, Math.PI / 2, 2.5 * Math.PI, 16)],
  G: [arc(0.33, 0.5, 0.31, 0.5, 0.25 * Math.PI, 1.9 * Math.PI, 16), [[0.6, 0.12], [0.6, 0.42], [0.34, 0.42]]],
  V: [[[0, 1], [0.3, 0], [0.6, 1]]],
  H: [[[0, 0], [0, 1]], [[0.6, 0], [0.6, 1]], [[0, 0.5], [0.6, 0.5]]],
  Z: [[[0, 1], [0.6, 1], [0, 0], [0.6, 0]]],
  S: [[[0.58, 0.84], [0.46, 0.97], [0.16, 0.98], [0.02, 0.82], [0.08, 0.62], [0.3, 0.52], [0.52, 0.4], [0.6, 0.2], [0.46, 0.03], [0.14, 0.02], [0, 0.17]]],
};

/** Where the plate's point (v, u) lies on its loft, and its offset there. */
export interface PlateFrame {
  readonly loft: Loft;
  readonly warp: (v: number, u: number) => readonly [number, number];
  readonly off: (v: number, u: number) => number;
  /** The plate's last move of each point (clear of the horse's legs), which the cords take too. */
  readonly move?: (p: Vector3) => void;
}

/** A cord of `radius` along a stroke given in the plate's (v, u), each segment cut into pieces under `step` of (v, u) units. */
export function cord(sc: Sculpt, frame: PlateFrame, stroke: readonly (readonly [number, number])[], radius: number, step = 0.02): void {
  const points: Vector3[] = [];
  for (let i = 0; i + 1 < stroke.length; i += 1) {
    const [v0, u0] = stroke[i] ?? [0, 0];
    const [v1, u1] = stroke[i + 1] ?? [0, 0];
    const n = Math.max(1, Math.ceil(Math.hypot(v1 - v0, u1 - u0) / step));
    for (const s of span(0, 1, n + 1).slice(i === 0 ? 0 : 1)) {
      const [v, u] = [v0 + (v1 - v0) * s, u0 + (u1 - u0) * s];
      const [y, a] = frame.warp(v, u);
      const p = ringPoint(frame.loft.ring(y), a, frame.off(v, u) + radius * 0.6);
      frame.move?.(p);
      points.push(p);
    }
  }
  if (points.length > 1) sc.tube(points, points.map(() => radius), 6);
}

/**
 * Roman capitals for raised letters (DT271714's K48 / GVG / HZS): each stroke with its weight (1 a thick stroke, a sixth of the letter's height
 * across; the thin strokes and the serifs less), in a box 0.6 wide and 1 tall.
 */
const ROMAN: Readonly<Record<string, readonly (readonly [Stroke, number])[]>> = {
  K: [
    [[[0.07, 0], [0.07, 1]], 1],
    [[[0.1, 0.42], [0.55, 1]], 0.5],
    [[[0.22, 0.6], [0.58, 0]], 1],
    [[[-0.06, 0.015], [0.2, 0.015]], 0.4],
    [[[-0.06, 0.985], [0.2, 0.985]], 0.4],
    [[[0.44, 0.985], [0.64, 0.985]], 0.4],
    [[[0.46, 0.015], [0.68, 0.015]], 0.4],
  ],
  '4': [
    [[[0.44, 1], [0.02, 0.3]], 0.5],
    [[[0, 0.3], [0.62, 0.3]], 0.5],
    [[[0.44, 1], [0.44, 0]], 1],
    [[[0.32, 0.015], [0.56, 0.015]], 0.4],
  ],
  '8': [
    [arc(0.3, 0.76, 0.19, 0.21, -Math.PI / 2, 1.5 * Math.PI, 18), 0.8],
    [arc(0.3, 0.28, 0.25, 0.27, Math.PI / 2, 2.5 * Math.PI, 20), 0.85],
  ],
  G: [
    [arc(0.33, 0.5, 0.29, 0.48, 0.28 * Math.PI, 1.95 * Math.PI, 20), 1],
    [[[0.6, 0.04], [0.6, 0.42]], 1],
    [[[0.6, 0.42], [0.36, 0.42]], 0.45],
    [[[0.55, 0.92], [0.55, 0.7]], 0.4],
  ],
  V: [
    [[[0.02, 1], [0.3, 0]], 1],
    [[[0.6, 1], [0.3, 0]], 0.5],
    [[[-0.1, 0.985], [0.16, 0.985]], 0.4],
    [[[0.48, 0.985], [0.7, 0.985]], 0.4],
  ],
  H: [
    [[[0.04, 0], [0.04, 1]], 1],
    [[[0.56, 0], [0.56, 1]], 1],
    [[[0.04, 0.52], [0.56, 0.52]], 0.5],
    ...[0.04, 0.56].flatMap((x) => [0.015, 0.985].map((y) => [[[x - 0.13, y], [x + 0.13, y]], 0.4] as const)),
  ],
  Z: [
    [[[0.02, 0.985], [0.58, 0.985]], 0.5],
    [[[0.56, 0.98], [0.04, 0.02]], 1],
    [[[0.02, 0.015], [0.6, 0.015]], 0.5],
    [[[0.02, 0.985], [0.02, 0.84]], 0.4],
    [[[0.6, 0.015], [0.6, 0.16]], 0.4],
  ],
  S: [
    [[[0.58, 0.84], [0.46, 0.97], [0.16, 0.98], [0.03, 0.82], [0.08, 0.63], [0.3, 0.52], [0.52, 0.4], [0.6, 0.2], [0.46, 0.03], [0.14, 0.02], [0, 0.17]], 0.9],
    [[[0.58, 0.96], [0.58, 0.78]], 0.4],
    [[[0, 0.04], [0, 0.22]], 0.4],
  ],
};

/**
 * A line of text in raised Roman capitals on the surface: `text`'s glyphs from (v, u) = `at` along +u by `side` (the left side's angles run
 * negative), each `height` in v and `width` in u for a glyph box's 1 and 0.6, `gap` apart; a thick stroke `stroke` metres across, standing `lift`.
 */
export function inscribe(sc: Sculpt, surface: Surface, out: (v: number, u: number) => Vector3, text: string, at: readonly [number, number], side: number, height: number, width: number, gap: number, stroke: number, lift: number): void {
  let u = at[1];
  for (const ch of text) {
    for (const [points, weight] of ROMAN[ch] ?? []) {
      bar(sc, surface, out, points.map(([x, y]) => [at[0] + y * height, side * (u + (x / 0.6) * width)] as const), stroke * weight, lift);
    }
    u += width + gap;
  }
}
