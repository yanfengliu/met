/**
 * The names cut round the six portraits, in an own plain alphabet of straight strokes.
 * Evidence: Epicgenius 2023 (frames 27, 31 and 45): thin capitals 0.09 m high between 0.51 and 0.6 m from each middle, read from the left over the top, with a
 * point after every word; REMBRANDT·HARMENSZ·VAN·RYN, DONATO·BRAMANTE and RAFFAELLO·SANZIO whole, DIEGO·VELASQVEZ nearly so. A capital hides the end of
 * Michelangelo's in every photograph seen, and Dürer's is worn: ALBERTVS and a D can be made out. Both ends are filled in here in the spelling of the rest, and
 * Michelangelo's cut short, for his letters stand too wide apart to leave room for more.
 */
import * as THREE from 'three';

import type { CarvedBuilder } from './carve.js';

type Stroke = readonly [x0: number, y0: number, x1: number, y1: number];
/** Each letter's width and strokes, in heights of a letter. */
const LETTERS: Readonly<Record<string, readonly [width: number, ...strokes: Stroke[]]>> = {
  A: [0.8, [0, 0, 0.4, 1], [0.4, 1, 0.8, 0], [0.16, 0.36, 0.64, 0.36]],
  B: [0.58, [0, 0, 0, 1], [0, 1, 0.36, 0.98], [0.36, 0.98, 0.52, 0.76], [0.52, 0.76, 0.34, 0.54], [0, 0.53, 0.36, 0.53], [0.36, 0.53, 0.58, 0.27], [0.58, 0.27, 0.36, 0.02], [0.36, 0.02, 0, 0]],
  C: [0.72, [0.72, 0.85, 0.3, 1], [0.3, 1, 0, 0.5], [0, 0.5, 0.3, 0], [0.3, 0, 0.72, 0.15]],
  D: [0.72, [0, 0, 0, 1], [0, 1, 0.42, 0.96], [0.42, 0.96, 0.72, 0.64], [0.72, 0.64, 0.72, 0.36], [0.72, 0.36, 0.42, 0.04], [0.42, 0.04, 0, 0]],
  E: [0.55, [0, 0, 0, 1], [0, 1, 0.55, 1], [0, 0.52, 0.48, 0.52], [0, 0, 0.55, 0]],
  F: [0.52, [0, 0, 0, 1], [0, 1, 0.52, 1], [0, 0.52, 0.46, 0.52]],
  G: [0.76, [0.74, 0.85, 0.3, 1], [0.3, 1, 0, 0.5], [0, 0.5, 0.3, 0], [0.3, 0, 0.76, 0.1], [0.76, 0.1, 0.76, 0.45]],
  H: [0.72, [0, 0, 0, 1], [0.72, 0, 0.72, 1], [0, 0.52, 0.72, 0.52]],
  I: [0.05, [0.025, 0, 0.025, 1]],
  L: [0.5, [0, 0, 0, 1], [0, 0, 0.5, 0]],
  M: [0.9, [0, 0, 0.08, 1], [0.08, 1, 0.45, 0.2], [0.45, 0.2, 0.82, 1], [0.82, 1, 0.9, 0]],
  N: [0.72, [0, 0, 0, 1], [0, 1, 0.72, 0], [0.72, 0, 0.72, 1]],
  O: [0.82, [0.41, 1, 0, 0.72], [0, 0.72, 0, 0.28], [0, 0.28, 0.41, 0], [0.41, 0, 0.82, 0.28], [0.82, 0.28, 0.82, 0.72], [0.82, 0.72, 0.41, 1]],
  Q: [0.82, [0.41, 1, 0, 0.72], [0, 0.72, 0, 0.28], [0, 0.28, 0.41, 0], [0.41, 0, 0.82, 0.28], [0.82, 0.28, 0.82, 0.72], [0.82, 0.72, 0.41, 1], [0.5, 0.25, 0.85, -0.1]],
  R: [0.62, [0, 0, 0, 1], [0, 1, 0.38, 0.98], [0.38, 0.98, 0.54, 0.75], [0.54, 0.75, 0.38, 0.52], [0.38, 0.52, 0, 0.5], [0.24, 0.5, 0.62, 0]],
  S: [0.54, [0.52, 0.88, 0.25, 1], [0.25, 1, 0.05, 0.76], [0.05, 0.76, 0.5, 0.26], [0.5, 0.26, 0.28, 0], [0.28, 0, 0.02, 0.13]],
  T: [0.66, [0.33, 0, 0.33, 1], [0, 1, 0.66, 1]],
  U: [0.7, [0, 1, 0, 0.2], [0, 0.2, 0.35, 0], [0.35, 0, 0.7, 0.2], [0.7, 0.2, 0.7, 1]],
  V: [0.76, [0, 1, 0.38, 0], [0.38, 0, 0.76, 1]],
  Y: [0.7, [0, 1, 0.35, 0.48], [0.7, 1, 0.35, 0.48], [0.35, 0.48, 0.35, 0]],
  Z: [0.6, [0, 1, 0.6, 1], [0.6, 1, 0, 0], [0, 0, 0.6, 0]],
  '·': [0.12, [0, 0.5, 0.12, 0.5]],
};
/** The circle that the letters stand on, their height, half a stroke's width, and how far they lie before the field, so that the two are told apart from the avenue; metres. */
const [FOOT, HIGH, THIN] = [0.514, 0.086, 0.0055];
export const CUT = 0.005;

/** A name whose first letter stands `half` degrees left of the top and whose last as far right of it, its strokes in black dirt on a field at z = `field`. */
export function nameInto(b: CarvedBuilder, name: string, half: number, field: number): void {
  const letters = Array.from(name, (c) => LETTERS[c] ?? ([0.5] as const));
  // Every gap between two letters is alike: what is left of the arc from the first one's middle to the last one's.
  const [from, middle] = [Math.PI / 2 + (half * Math.PI) / 180, FOOT + HIGH / 2];
  const widths = letters.map(([width]) => width * HIGH);
  const [first, last] = [widths[0] ?? 0, widths.at(-1) ?? 0];
  const gap = (((2 * half * Math.PI) / 180) * middle - widths.reduce((sum, w) => sum + w, 0) + (first + last) / 2) / Math.max(1, letters.length - 1);
  let along = -first / 2;
  b.soot = 0.78;
  for (const [width, ...strokes] of letters) {
    // A letter stands upright on the circle at its own middle.
    const a = from - (along + (width * HIGH) / 2) / middle;
    const [up, right] = [new THREE.Vector3(Math.cos(a), Math.sin(a), 0), new THREE.Vector3(Math.sin(a), -Math.cos(a), 0)];
    const at = (x: number, y: number): THREE.Vector3 => right.clone().multiplyScalar((x - width / 2) * HIGH).addScaledVector(up, FOOT + y * HIGH).setZ(field + CUT);
    for (const [x0, y0, x1, y1] of strokes) {
      const [p, q] = [at(x0, y0), at(x1, y1)];
      const side = new THREE.Vector3(p.y - q.y, q.x - p.x, 0).setLength(THIN);
      b.polygon([p.clone().sub(side), q.clone().sub(side), q.clone().add(side), p.clone().add(side)]);
    }
    along += width * HIGH + gap;
  }
}
