/** Bare legs, for whoever wears shorts, a skirt or a dress. */
import type { V3 } from '../rig/skeleton.js';
import { B } from '../rig/skeleton.js';
import type { Weights } from '../rig/weights.js';
import { SLOT, addGrid } from '../draw/mesh.js';
import type { MeshBuilder } from '../draw/mesh.js';
import type { Body } from './form.js';
import { bent, smooth } from '../wear/cut.js';

const bell = (t: number): number => Math.exp(-t * t);
/** How far below the ankle joint skin and socks go on into the shoe, and how much narrower the foot gets there, `up` metres above the joint. */
export const INTO_SHOE = 0.03;
export const narrower = (up: number): number => {
  const t = Math.min(1, Math.max(0, (0.004 - up) / (INTO_SHOE - 0.004)));
  return 0.009 * t * t * (3 - 2 * t);
};

/**
 * Skin of one leg from `from` metres below the hip joint to `short` metres above the ankle's end: under the top of a sock, or into the shoe.
 * `more` metres of thigh above that are for whoever sees under a skirt's hem as it swings: slimmer than a thigh is, or they would come through the cloth.
 */
export function bareLeg(out: MeshBuilder, body: Body, weights: Weights, side: 0 | 1, from: number, layer: number, step: number, short: number, more = 0): void {
  const thigh = body.thigh[side], shin = body.shin[side], o = side * 4;
  const hip = body.joints.p[B.thigh + o] ?? [0, 0, 0], knee = body.joints.p[B.shin + o] ?? [0, 0, 0];
  const length = Math.hypot(knee[0] - hip[0], knee[1] - hip[1], knee[2] - hip[2]), total = length + shin.end - short, tube = bent(thigh, shin, length, 0.05);
  const top = from - more, rows = 4 * Math.round((total - top) / 0.022 / 4), cols = 20, down = (i: number): number => top + ((total - top) * i * (1.5 - (0.5 * i) / rows)) / rows;
  const at = (i: number, j: number): V3 => {
    // Rows lie closer together toward the ankle, which has the smaller forms.
    const s = down(i), a = (j / cols) * 2 * Math.PI, t = s - length, ahead = Math.max(0, Math.cos(a)), behind = Math.max(0, -Math.cos(a));
    // The two ankle bones, the outer one lower, and the hollows beside the tendon.
    const up = shin.end - t, round = a > Math.PI ? a - 2 * Math.PI : a;
    const p = tube(s, a, 0.005 * (bell((up + 0.002) / 0.014) * bell((round - 1.72) / 0.42) + bell((up - 0.008) / 0.014) * bell((round + 1.5) / 0.42)) - 0.004 * bell((up - 0.035) / 0.032) * bell((Math.abs(round) - 2.4) / 0.36) - narrower(up) - 0.022 * smooth(0, 0.09, from - s));
    // The kneecap with the dent above and below it, the hollow behind, the two heads of the calf.
    const cap = 0.007 * bell(t / 0.026) * ahead ** 3 - 0.003 * (bell((t + 0.05) / 0.016) + bell((t - 0.045) / 0.014)) * ahead ** 2;
    const calf = -0.003 * bell((t - 0.13) / 0.06) * bell(Math.sin(a) / 0.22) * behind + 0.004 * bell((t - 0.004) / 0.03) * behind ** 2;
    return [p[0], p[1], p[2] + cap + calf];
  };
  const normal = (i: number, j: number): V3 => {
    const a = at(Math.min(rows, i + 0.5), j), b = at(Math.max(0, i - 0.5), j), c = at(i, j + 0.5), d = at(i, j - 0.5);
    const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]] as const, v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]] as const;
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const, l = Math.hypot(n[0], n[1], n[2]) * (side === 0 ? 1 : -1);
    return [n[0] / l, n[1] / l, n[2] / l];
  };
  addGrid(out, {
    rows: rows + 1, cols, closed: true, flip: side === 1, slot: SLOT.skin, sheet: layer, position: at, normal, hold: (i, j) => weights.leg(at(i, j), true, side, step === 4),
    // Under the hem it is dark, and the legs shade each other.
    shade: (i, j) => Math.min(1, Math.max(0.15, 0.3 + (down(i) - from) / 0.12)) * (1 - 0.22 * Math.max(0, -Math.sin((j / cols) * 2 * Math.PI))),
  }, step);
}
