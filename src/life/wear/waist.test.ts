/** Where a top that is not tucked in hangs over trousers: nobody sees through between the two, and a leg that swings does not bring the trousers out through the hem. */
import { describe, expect, it } from 'vitest';
import { makeParts } from '../cast/parts.js';
import type { Mesh } from '../draw/mesh.js';
import { B, RIGHT_LEG } from '../rig/skeleton.js';
import { MEDIUM, Rig, SKIN } from '../rig/skin.js';
import { figureOf } from './figures.js';

// The tops whose hems hang highest and lowest over each figure's trousers.
const WORN = [['man', 'teeM', 'chinosM'], ['man', 'shirtM', 'jeansM'], ['woman', 'knitW', 'jeansW'], ['woman', 'teeW', 'wideW']] as const;
const made = new Map(WORN.flatMap(([, top, low]) => [`top.${top}`, `bottom.${low}.low`]).map((name) => [name, makeParts([name], () => 0).get(name)?.meshes ?? []] as const));

/** Directions round the body, and heights over the floor in steps of 5 mm from `FOOT` up: coarser cells hide what a stair brings out. */
const WAYS = 72, HIGH = 80, FOOT = 0.75, STEP = 0.005;
/** Whether a point goes with an arm: sleeves hang beside the hips. */
const sleeve = (m: Mesh, v: number): boolean => [0, 1, 2, 3].some((k) => (m.weight[v * 4 + k] ?? 0) > 40 && ((bone) => (bone > B.shoulder && bone < B.thigh) || (bone >= B.elbowHalf && bone < B.skirtFront))(m.bone[v * 4 + k] ?? 0));
/** How far from the middle of the body a mesh reaches in each direction at each height, with the bones as `skin` has them; 0 where there is nothing. */
function reach(m: Mesh, skin: Float32Array): Float64Array {
  const out = new Float64Array(WAYS * HIGH), place = new Float64Array(m.position.length);
  for (let v = 0; v < place.length / 3; v++)
    for (let k = 0; k < 4; k++)
      for (let c = 0; c < 3; c++) {
        const o = (m.bone[v * 4 + k] ?? 0) * 12 + c * 4, [x = 0, y = 0, z = 0] = m.position.subarray(v * 3, v * 3 + 3);
        place[v * 3 + c] = (place[v * 3 + c] ?? 0) + ((m.weight[v * 4 + k] ?? 0) * ((skin[o] ?? 0) * x + (skin[o + 1] ?? 0) * y + (skin[o + 2] ?? 0) * z + (skin[o + 3] ?? 0))) / 255;
      }
  for (let t = 0; t < m.index.length; t += 3) {
    const [a = 0, b = 0, c = 0] = m.index.subarray(t, t + 3);
    if (sleeve(m, a) || sleeve(m, b) || sleeve(m, c)) continue;
    for (let i = 0; i <= 9; i++)
      for (let j = 0; j <= 9 - i; j++) {
        const p = (k: number): number => ((place[a * 3 + k] ?? 0) * i + (place[b * 3 + k] ?? 0) * j + (place[c * 3 + k] ?? 0) * (9 - i - j)) / 9;
        const x = p(0), z = p(2) + 0.01, row = Math.floor((p(1) - FOOT) / STEP), cell = (Math.floor((Math.atan2(x, z) / (2 * Math.PI) + 0.5) * WAYS) % WAYS) * HIGH + row;
        if (row >= 0 && row < HIGH) out[cell] = Math.max(out[cell] ?? 0, Math.hypot(x, z));
      }
  }
  return out;
}
/** The bones of a figure who stands as it was made, with its thighs `left` and `right` radians ahead. */
function stand(figure: 'man' | 'woman', left = 0, right = 0): Float32Array {
  const rig = new Rig(figureOf(figure).body.figure), local = rig.bind.slice(), skin = new Float32Array(SKIN);
  for (const [j, ahead] of [[B.thigh, left], [B.thigh + RIGHT_LEG, right]] as const) {
    const [x = 0, y = 0, z = 0, w = 1] = local.subarray(j * 4, j * 4 + 4), s = Math.sin(-ahead / 2), c = Math.cos(ahead / 2);
    local.set([c * x + s * w, c * y - s * z, c * z + s * y, c * w - s * x], j * 4);
  }
  rig.pose(local, 0, rig.offsets[1] ?? 0, 0, MEDIUM, skin, 0);
  return skin;
}
const mesh = (name: string, level: number): Mesh => {
  const m = made.get(name)?.[level];
  if (m === undefined) throw new Error(`${name} was not made`);
  return m;
};

describe('a top over trousers', () => {
  it('hides where they end, all round and in every mesh', () => {
    for (const [figure, top, low] of WORN)
      for (const level of [0, 1, 2]) {
        const skin = stand(figure), over = reach(mesh(`top.${top}`, level), skin), under = reach(mesh(`bottom.${low}.low`, level), skin);
        for (let way = 0; way < WAYS; way++) {
          const rows = (reached: Float64Array): number[] => Array.from({ length: HIGH }, (_, r) => r).filter((r) => (reached[way * HIGH + r] ?? 0) > 0), hem = rows(over)[0] ?? HIGH, edge = rows(under).at(-1) ?? 0;
          expect((edge - hem) * STEP, `metres of ${low} under ${top}, mesh ${String(level)}, way ${String(way)}`).toBeGreaterThan(0.018);
        }
      }
  });

  it('keeps them inside when a leg swings', () => {
    for (const [figure, top, low] of WORN)
      // Standing, a long step, and a stair.
      for (const [left, right] of [[0, 0], [0.45, -0.4], [0.9, 0], [0, 0.9]] as const) {
        const skin = stand(figure, left, right), over = reach(mesh(`top.${top}`, 0), skin), under = reach(mesh(`bottom.${low}.low`, 0), skin);
        const out = Array.from(over, (r, cell) => (r > 0 && cell % HIGH > 0 && (over[cell - 1] ?? 0) > 0 ? (under[cell] ?? 0) - r : 0));
        // A leg raised for a stair brought them out by up to 42 mm while the hem went with the skirts' bones.
        expect(Math.max(...out), `metres of ${low} out through ${top}, thighs ${String(left)} and ${String(right)} ahead`).toBeLessThan(0.004);
      }
  });
});
