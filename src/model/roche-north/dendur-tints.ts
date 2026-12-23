/**
 * The colours of the stones of the Temple of Dendur, linear reflectance, one letter each for the tables of joints in ./temple.ts and ./dendur-gate.ts.
 * Read from P4, DT563, DP240336 and interior-images.md #13, #14 and #39 against the grey-tan back wall in the same light (dendur.md, The stone's colour).
 */
import type { Colour } from './dendur-stones.js';

export const TINT = {
  /** The lower courses, rubbed pale: tan and grey-tan. */
  t: [0.356, 0.272, 0.225],
  p: [0.385, 0.304, 0.26],
  /** Red-brown, and the purple-brown of the upper courses. */
  b: [0.33, 0.21, 0.157],
  m: [0.258, 0.171, 0.139],
  r: [0.257, 0.157, 0.128],
  /** Fresh faces where the skin has split off: ochre. */
  o: [0.45, 0.262, 0.152],
  /** Pitted grey-brown: the columns' heads and raw stone; and the pocked stumps of the temple's cornice, between half as bright as the architrave, by day (#14), and as bright, under lamps (DT563). */
  g: [0.272, 0.196, 0.15],
  k: [0.215, 0.148, 0.113],
  /** The plain modern fills; those among the stumps are duller. */
  f: [0.35, 0.284, 0.212],
  d: [0.255, 0.206, 0.15],
  /** The undressed stones at the back, and the dark red one at the foot of the south wall. */
  u: [0.31, 0.19, 0.125],
  n: [0.235, 0.128, 0.08],
  /** The old paving in the plinths by the gate: hardly redder than the granite round it, and as pale where it is worn (#13, #39). */
  a: [0.255, 0.226, 0.196],
  w: [0.37, 0.334, 0.296],
} as const satisfies Record<string, Colour>;

export type TintKey = keyof typeof TINT;

/** `colour` as one stone among others has it: up to half of `light` of itself lighter or darker, and half of `warm` redder or greyer. */
export function varied([r, g, b]: Colour, seed: number, light: number, warm: number): Colour {
  const s = Math.sin(seed * 12.9898) * 43758.5453;
  const l = 1 + light * (s - Math.floor(s) - 0.5);
  const q = Math.sin(seed * 78.233 + 1.7) * 24634.6345;
  const w = warm * (q - Math.floor(q) - 0.5);
  return [r * l * (1 + w), g * l, b * l * (1 - w)];
}

/** A stone's own colour: its letter's, a little lighter or darker and a little redder or greyer than the next one's. */
export const tint = (key: string, seed: number): Colour => varied(TINT[key as TintKey], seed, 0.15, 0.06);
