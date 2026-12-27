/** A coat carried over the left forearm, as many do in the hall from autumn to spring: folded once, so that a shorter layer hangs over a longer one. */
import { valueNoise } from '../../model/lib/organic.js';
import { armsOf } from '../rig/stance.js';
import { B, qinv, qmul, qrot } from '../rig/skeleton.js';
import type { Quat, V3 } from '../rig/skeleton.js';
import { MEDIUM } from '../rig/skin.js';
import { rigid } from '../rig/weights.js';
import type { Body } from '../body/form.js';
import { MeshBuilder, SLOT } from '../draw/mesh.js';
import type { Mesh } from '../draw/mesh.js';
import { cross } from './strap.js';
import { ribbon, unit } from './trim.js';

/** Metres from the bone of the forearm to the cloth over its sleeve. */
const OVER = 0.054;
/** Layers: metres along the forearm from the elbow, how far each side hangs below the arm, outside and toward the body, how far it lies off the arm's cloth, and points across and down. */
const LAYERS = [
  { from: 0.075, to: 0.285, out: 0.46, inn: 0.41, off: 0, seed: 3 },
  { from: 0.06, to: 0.235, out: 0.33, inn: 0.3, off: 0.009, seed: 11 },
] as const;
const ACROSS = 20, DOWN = 32;

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function coatOver(body: Body): Mesh[] {
  const { turns } = armsOf(body.figure, MEDIUM, 'coat'), q = (i: number): Quat => [turns[i] ?? 0, turns[i + 1] ?? 0, turns[i + 2] ?? 0, turns[i + 3] ?? 1];
  // The forearm as it is held; from there back to the pose the bodies are built in.
  const held = qmul(qmul(q(0), q(4)), q(8)), home = qmul(body.joints.q[B.forearm] ?? [0, 0, 0, 1], qinv(held)), elbow = body.joints.p[B.forearm] ?? [0, 0, 0];
  const along = qrot(held, [1, 0, 0]), aside = unit(cross(along, [0, -1, 0])), k = body.figure.height / 1.76;
  // Metres along the arm, out from it and down from it, as it is held.
  const at = (a: number, o: number, d: number): V3 => {
    const v = qrot(home, [(along[0] * a + aside[0] * o) * k, (along[1] * a - d) * k, (along[2] * a + aside[2] * o) * k]);
    return [elbow[0] + v[0], elbow[1] + v[1], elbow[2] + v[2]];
  };
  const hold = rigid(B.forearm), shades: number[][] = [];
  const layer = ({ from, to, out, inn, off, seed }: (typeof LAYERS)[number]): V3[][] => {
    const r = OVER + off, round = (Math.PI / 2) * r, mid = (from + to) / 2;
    shades.length = 0;
    return Array.from({ length: DOWN + 1 }, (_, i) => {
      // From the outer hem up over the arm and down to the inner one.
      const s = -(out + round) + ((out + inn + 2 * round) * i) / DOWN, side = s < 0 ? 1 : -1, hangs = Math.max(0, Math.abs(s) - round), t = Math.min(1, Math.abs(s) / round) * (Math.PI / 2);
      const row: number[] = [];
      shades.push(row);
      return Array.from({ length: ACROSS + 1 }, (_, j) => {
        const u = j / ACROSS, wide = 1 + 0.3 * smooth(0, 0.4, hangs), x = mid + (from - mid + (to - from) * u) * wide;
        // Cloth that is gathered over an arm hangs in folds that begin at it, run down and grow; a few long ones, never even.
        const lean = 0.8 * (valueNoise(u * 2, hangs * 3, side * 5, seed) - 0.5), wave = Math.sin((u * 2.6 + lean + side * 0.21 + seed) * 2 * Math.PI) + 0.5 * Math.sin((u * 5.3 - lean * 1.3 + seed * 0.37) * 2 * Math.PI + hangs * 4);
        const deep = 0.004 + 0.014 * smooth(0, 0.28, hangs), lift = (wave / 1.5) * deep;
        row.push(0.62 + 0.38 * smooth(-1.1, 0.7, wave) - 0.12 * smooth(0.3, 0.45, hangs) * (side < 0 ? 1 : 0));
        // Hems hang aslant and are not level.
        const slip = 1 + 0.05 * (u - 0.5) * side + 0.05 * (valueNoise(u * 3, 1, side, seed) - 0.5), close = r * (1 - 0.45 * smooth(0, 0.22, hangs));
        // Toward the elbow and the wrist both sides roll in, or the sheet would show its edge to whoever stands before it.
        const roll = 1 - 0.75 * (smooth(0.68, 1, u) + smooth(0.3, 0, u)) * smooth(0, 0.08, hangs);
        return hangs > 0 ? at(x, side * (close + lift) * roll, hangs * slip * (0.94 + 0.06 * roll)) : at(x, side * Math.sin(t) * (r + lift), -Math.cos(t) * (r + lift));
      });
    });
  };
  const sheets = LAYERS.map((l) => ({ rows: layer(l), shade: shades.map((row) => [...row]) }));
  return [1, 2, 4].map((every) => {
    const out = new MeshBuilder(), o = { slot: SLOT.prop, sheet: 0, hold: () => hold };
    sheets.forEach(({ rows, shade }, n) => { ribbon(out, rows, false, false, { ...o, shade: (i, j) => (shade[Math.min(DOWN, Math.max(0, i))]?.[Math.min(ACROSS, Math.max(0, j))] ?? 1) * (n === 0 ? 0.92 : 1) }, every); });
    return out.done();
  });
}
