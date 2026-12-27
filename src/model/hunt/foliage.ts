/**
 * Leaves, flowers, fruit and scrolls for the front's skyline (./antefix.ts, ./block-crown.ts, ./cresting.ts): solids of a few faces each that stand toward +Z on
 * whatever is behind them, their edges let into it, each with its own dirt: pale on its ridges, black in its grooves and grey along its edges, where the wet stays.
 */
import * as THREE from 'three';

import { studInto, type CarvedBuilder } from './carve.js';
import { reliefInto, stainedGridInto, type Vec2 } from './relief.js';

const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** A leaf's section for `stemInto`: a ridge over a flat back. */
export const WEDGE: readonly Vec2[] = [[1, 0], [0, 1], [-1, 0]];

/** Relief that rises from a rim: `rings` rings of `spokes` points from its middle out, counter-clockwise from the front, the last of them in the ground. */
export function domeInto(b: CarvedBuilder, spokes: number, rings: number, at: (k: number, j: number) => THREE.Vector3, soot: (k: number, j: number) => number): void {
  const rows = Array.from({ length: rings }, (_, j) => Array.from({ length: spokes }, (__, k) => at(k, j)));
  stainedGridInto(b, rows, soot, { wrapU: true, flip: true });
  b.soot = 0.8;
  b.back(() => { b.polygon([...(rows.at(-1) ?? [])].reverse()); });
}

/** A round piece of relief about (x, y): rings from its middle out, [radius, how far its even spokes stand and its odd ones, the soot of both]. */
export type Ring = readonly [r: number, crest: number, gap: number, pale: number, dark: number];
export function discInto(b: CarvedBuilder, x: number, y: number, spokes: number, rings: readonly Ring[]): void {
  domeInto(b, spokes, rings.length, (k, j) => {
    const [r, crest, gap] = rings[j] ?? [0, 0, 0];
    const a = (2 * Math.PI * k) / spokes;
    return v3(x + r * Math.cos(a), y + r * Math.sin(a), k % 2 === 0 ? crest : gap);
  }, (k, j) => rings[j]?.[k % 2 === 0 ? 3 : 4] ?? 0.5);
}

/** A flower of `petals` round an eye, `r` in radius about (x, y), standing `h` from `z0`. */
export function rosetteInto(b: CarvedBuilder, x: number, y: number, z0: number, r: number, h: number, petals: number): void {
  const at = (t: number, petal: number, groove: number, pale: number, dark: number): Ring => [r * t, z0 + h * petal, z0 + h * groove, pale, dark];
  discInto(b, x, y, 2 * petals, [at(0, 0.8, 0.8, 0.1, 0.1), at(0.36, 0.32, 0.28, 0.75, 0.95), at(0.72, 1, 0.55, 0.05, 0.7), at(1, 0, 0, 0.75, 0.9)]);
}

/** A round fruit of radius `r` about (x, y), half sunk in the plane z = `z0`. */
export function fruitInto(b: CarvedBuilder, x: number, y: number, z0: number, r: number): void {
  b.soot = (_x, _y, z) => (z > z0 + 0.5 * r ? 0.04 : 0.8);
  studInto(b, v3(x, y, z0), v3(1, 0, 0), v3(0, 1, 0), r, r, 1.05 * r, 6, { sink: 0.02, turn: 0.4 });
}

/** A plain leaf from the middle of its foot to its tip, `half` wide each side, with a sharp rib down its front; `tip` is the soot along its edges. */
export function bladeInto(b: CarvedBuilder, foot: THREE.Vector3, tip: THREE.Vector3, half: number, edges = 0.4): void {
  const [dx, dy] = [tip.x - foot.x, tip.y - foot.y];
  const length = Math.max(1e-9, Math.hypot(dx, dy));
  const at = (t: number, u: number, out: number): THREE.Vector3 => v3(foot.x + dx * t + (u * half * dy) / length, foot.y + dy * t - (u * half * dx) / length, foot.z + (tip.z - foot.z) * t + out);
  const rim = [at(0, -0.85, 0), at(0, 0.85, 0), at(0.55, 1, 0), at(1, 0, 0), at(0.55, -1, 0)];
  const [rib, back] = [at(0.5, 0, 0.8 * half), at(0.4, 0, -half)];
  rim.forEach((p, k) => {
    const q = rim[(k + 1) % rim.length] ?? p;
    b.soot = (_x, _y, z) => (z > rib.z - 0.002 ? 0.04 : edges);
    b.polygon([p, q, rib]);
    b.soot = 0.9;
    b.polygon([q, p, back]);
  });
}

/** A leaf cut into an odd number of lobes to the share `cut` of their length, longest in the middle, from its foot along the direction `angle`, its edge in the plane z = `z0`. */
export function lobedInto(b: CarvedBuilder, foot: Vec2, angle: number, length: number, lobes: number, z0: number, cut: number): void {
  const points = 2 * lobes - 1;
  const [c, q] = [Math.cos(angle), Math.sin(angle)];
  // Counter-clockwise from the foot's right corner.
  const outline: readonly Vec2[] = [[-0.03, -0.1], ...Array.from({ length: points }, (_, k): Vec2 => {
    const a = (1.25 * Math.PI * (k - (points - 1) / 2)) / points;
    const r = (0.6 + 0.4 * Math.cos(a)) * (k % 2 === 0 ? 1 : cut);
    return [r * Math.cos(a), r * Math.sin(a)];
  }), [-0.03, 0.1]];
  domeInto(b, outline.length, 3, (k, j) => {
    const [x, y] = outline[k] ?? [0, 0];
    const t = [0, 0.6, 1][j] ?? 1;
    return v3(foot[0] + length * t * (x * c - y * q), foot[1] + length * t * (x * q + y * c), z0 + length * (j === 0 ? 0.16 : j === 2 ? 0 : k % 2 === 1 ? 0.24 : 0.06));
  }, (k, j) => (j === 0 ? 0.3 : j === 2 ? 0.7 : k % 2 === 1 ? 0.05 : 0.95));
}

/**
 * The end of a scroll, wound about (x, y) on the plane z = `z0`: one roll between its edge and a black groove that winds in to the eye. `hand` is +1 when it opens
 * counter-clockwise.
 */
export function scrollInto(b: CarvedBuilder, x: number, y: number, z0: number, radius: number, high: number, hand: 1 | -1, spokes: number): void {
  // From the eye out: how far each ring stands and its soot. The groove goes from near the edge, where the roll starts, to near the eye, where it ends.
  const section: readonly (readonly [h: number, soot: number])[] = [[0.7, 0.3], [0.3, 1], [1, 0.05], [0, 0.65]];
  domeInto(b, spokes, section.length, (k, j) => {
    // The spokes run counter-clockwise whichever way it winds.
    const turn = hand === 1 ? k / (spokes - 1) : 1 - k / (spokes - 1);
    const a = (2 * Math.PI * (hand === 1 ? k : k + 1)) / spokes - (hand === 1 ? 0.6 : Math.PI - 0.6);
    const [groove, edge] = [0.72 - 0.4 * turn, 0.84 + 0.3 * turn];
    const r = j === 0 ? 0 : j === 1 ? groove : j === 2 ? (edge + groove) / 2 : edge;
    return v3(x + radius * r * Math.cos(a), y + radius * r * Math.sin(a), z0 + high * (section[j]?.[0] ?? 0) * (j === 2 ? 0.8 + 0.2 * turn : 1));
  }, (_k, j) => section[j]?.[1] ?? 0.5);
}

/** Part of a dish or a moon's band about (x, y), from the angle `from` counter-clockwise to `to` in radians: rings from its edge in, [share of the half-sizes `rx` and `ry`, how far it stands, soot]. */
export function sectorInto(b: CarvedBuilder, x: number, y: number, rx: number, ry: number, from: number, to: number, steps: number, rings: readonly (readonly [t: number, z: number, soot: number])[], back: number): void {
  const rows = rings.map(([t, z]) => Array.from({ length: steps + 1 }, (_, k) => {
    const a = from + ((to - from) * k) / steps;
    return v3(x + rx * t * Math.cos(a), y + ry * t * Math.sin(a), z);
  }));
  reliefInto(b, rows, (_i, j) => rings[j]?.[2] ?? 0.3, back);
}
