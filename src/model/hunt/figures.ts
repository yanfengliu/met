/**
 * Karl Bitter's carving on the front: a helmeted head of Athena between two brackets on each arch's keystone, six portraits of artists in ringed medallions
 * beside the arches, and the draped women who carry the flanks' entablature.
 * Evidence: Schneider 2019 (front-axis, zoomed), measured at each piece's own depth. The key is 1.3 m wide and 1.78 m tall; the helmet is the Corinthian
 * kind, pushed back so that its own small eyes stare over the brow. A medallion is 1.9 m across: a smooth rim, some fifty upright eggs, a line of beads and
 * a sunk field; each bust ends below in a curved cut that stands out over the ring. From south to north: a young man in a cap, his hair on his shoulder,
 * facing north; a bearded man facing south; a long-haired, bearded one full face; a round, bushy-haired one in a beret full face; a man with a pointed
 * beard facing north; a bald man with a great beard facing south. The women are about 3 m tall, one arm raised to the head and one bent at the waist, their
 * weight on one leg. The names recorded (Bramante, Michelangelo, Raphael, Dürer, Velázquez, Rembrandt) are not tied to places by any source read here, so
 * only what the photograph shows is carved.
 */
import * as THREE from 'three';

import { cached } from '../lib/cache.js';
import { ProfilePen } from '../lib/index.js';
import { against, seenAt } from '../lib/shown.js';
import { sweepInto } from '../lib/sweep.js';
import { CarvedBuilder, studInto } from './carve.js';
import { rosetteInto } from './cresting.js';
import { carvedGridInto, eyesInto, FACE, lensInto, maskInto, ROUND, slabInto, stemInto, STRANDS, voluteInto, type Vec2 } from './relief.js';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Stations of a stem: where it runs and how thick it is there. */
type Run = readonly (readonly [x: number, y: number, z: number, r: number])[];
function runInto(b: CarvedBuilder, run: Run, section: readonly Vec2[], s: 1 | -1 = 1): void {
  stemInto(b, run.map(([x, y, z]) => v3(s * x, y, z)), (k) => run[k]?.[3] ?? 0.05, section);
}

// --- The keystones ------------------------------------------------------------------------------

/** Angles round half the helmet from its front, degrees, and its levels: height over the key's foot, radii across and out, and how far the brim dips at the ears. */
const HALF_TURNS = [0, 4, 9, 13, 19, 25, 30, 40, 55, 75, 100, 142] as const;
const TURNS: readonly number[] = [...HALF_TURNS, ...HALF_TURNS.slice(1).reverse().map((a) => 360 - a)];
const HELMET: readonly (readonly [y: number, rx: number, rz: number, dip: number])[] = [
  [1.29, 0.2, 0.22, 0.24], [1.245, 0.28, 0.355, 0.26], [1.275, 0.295, 0.375, 0.235], [1.35, 0.292, 0.377, 0.15], [1.44, 0.288, 0.373, 0.06], [1.49, 0.285, 0.368, 0.02], [1.503, 0.284, 0.366, 0.01],
  [1.545, 0.279, 0.358, 0], [1.558, 0.277, 0.355, 0], [1.6, 0.262, 0.337, 0], [1.68, 0.216, 0.277, 0], [1.75, 0.135, 0.17, 0], [1.79, 0.02, 0.03, 0],
];

/** How far the helmet's face stands out from its dome or is cut into it, at `away` degrees from the front on level `j`: an eye hole either side of the nose-guard, a raised lid over each, the slit between the cheek-pieces. */
function visor(away: number, j: number): number {
  if ((j === 6 || j === 7) && away >= 13 && away <= 25) return -0.03;
  if ((j === 8 || j === 9) && away >= 9 && away <= 30) return 0.014;
  if (away === 0) return j >= 1 && j <= 3 ? -0.07 : j === 4 ? 0 : j <= 9 ? 0.022 : 0;
  return away === 4 && j >= 4 && j <= 8 ? 0.012 : 0;
}

/** The helmet pushed back over the brow: its brim arches from ear to ear, its own small eyes stare over the woman's. */
function helmetInto(b: CarvedBuilder): void {
  const rows = HELMET.map(([y, rx, rz, dip], j) => TURNS.map((deg) => {
    const a = (deg * Math.PI) / 180;
    const away = Math.min(deg, 360 - deg);
    const r = 1 + visor(away, j) / 0.36;
    return v3(rx * r * Math.sin(a), y - dip * Math.min(1, away / 100) ** 1.6, Math.max(0.02, 0.29 + rz * r * Math.cos(a)));
  }));
  const closed = (row: readonly THREE.Vector3[] | undefined, y: number): THREE.Vector3[] => (row ?? []).map(() => v3(0, y, 0.29));
  carvedGridInto(b, [closed(rows[0], 1.3), ...rows, closed(rows.at(-1), 1.795)], { wrapU: true, soot: 0.02, gain: 0.7 });
}

/** The front edge of a keystone's bracket, from its great scroll at the top down to its small one, as (out from the wall, up from the key's foot). */
const BRACKET: readonly Vec2[] = [[0.3, 1.5], [0.44, 1.49], [0.54, 1.41], [0.57, 1.3], [0.52, 1.19], [0.43, 1.12], [0.37, 1], [0.345, 0.8], [0.335, 0.62], [0.36, 0.5], [0.4, 0.4], [0.38, 0.29], [0.3, 0.23]];

/** One of the key's two brackets, about its own leaning middle plane: an S of two scrolls with a bead down its face and a volute on each side of its head. */
function bracketInto(b: CarvedBuilder, x: (y: number) => number): void {
  const w = 0.085;
  const columns: readonly Vec2[] = [[-w, 0], [-0.55 * w, 0.022], [-0.3 * w, -0.012], [0, 0.02], [0.3 * w, -0.012], [0.55 * w, 0.022], [w, 0]];
  const rows = BRACKET.map(([z, y]) => columns.map(([dx, out]) => v3(x(y) + dx, y, z + out)));
  carvedGridInto(b, [...rows].reverse());
  b.soot = 0.08;
  // Its flanks lean with it, so they are strips from the front edge to the wall, on which its back is.
  for (const s of [1, -1]) {
    const front = rows.map((row) => row[s === 1 ? row.length - 1 : 0] ?? v3(0, 0, 0));
    const back = front.map((p) => p.clone().setZ(0));
    b.grid(s === 1 ? [[...front].reverse(), [...back].reverse()] : [[...back].reverse(), [...front].reverse()], { flat: true, flip: true });
  }
  const [top, foot] = [rows[0] ?? [], rows.at(-1) ?? []];
  b.grid([top, top.map((p) => p.clone().setZ(0))], { flat: true });
  b.grid([foot.map((p) => p.clone().setZ(0)), foot], { flat: true });
  for (const side of [1, -1] as const) {
    for (const [y, z, r] of [[1.33, 0.39, 0.13], [0.36, 0.3, 0.075]] as const) {
      const mark = b.vertexCount;
      voluteInto(b, 0, 0, 0, r, 0.05, side === 1 ? 1 : -1, { spokes: 8 });
      b.transform(mark, new THREE.Matrix4().makeRotationY((side * Math.PI) / 2).setPosition(x(y) + side * (w - 0.005), y, z));
    }
  }
}

/** The head on each keystone, between its brackets, over a round moulding with a rosette. Origin at the key's foot on the wall's face, +Z out. */
export function athenaKey(): THREE.BufferGeometry {
  return cached('hunt-athena-key', {}, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [0.12, 0.4];
    b.soot = 0.16;
    b.box([-0.37, 0.1, -0.02], [0.37, 1.46, 0.27]);
    for (const s of [1, -1] as const) {
      bracketInto(b, (y) => s * (0.375 + 0.055 * y));
      // Outside each bracket a long leaf hangs against the wall, its tip curled.
      runInto(b, [[0.555, 1.34, 0.08, 0.03], [0.585, 1.2, 0.11, 0.065], [0.605, 1.02, 0.12, 0.075], [0.59, 0.88, 0.11, 0.05]], STRANDS, s);
      voluteInto(b, s * 0.575, 0.82, 0.06, 0.075, 0.12, s === 1 ? -1 : 1, { spokes: 8, start: Math.PI / 2 });
      // Hair falls from under the helmet beside the face.
      runInto(b, [[0.2, 1.24, 0.38, 0.06], [0.255, 1.08, 0.37, 0.085], [0.265, 0.9, 0.35, 0.085], [0.235, 0.74, 0.32, 0.07], [0.2, 0.62, 0.31, 0.035]], STRANDS, s);
    }
    // Neck and breast, then the face and the helmet over it.
    runInto(b, [[0, 0.86, 0.34, 0.12], [0, 0.68, 0.33, 0.13], [0, 0.54, 0.29, 0.25], [0, 0.38, 0.23, 0.33]], ROUND.map(([u, w]) => [u, 0.62 * w]));
    const face = new THREE.Matrix4().makeTranslation(0, 0.99, 0.33);
    maskInto(b, FACE, 0.2, 0.27, 0.27, face);
    eyesInto(b, 0.2, 0.27, 0.27, face);
    helmetInto(b);
    // The foot: a round moulding under a fillet, returned to the wall, black underneath.
    const roll = new ProfilePen(-0.05, 0).to(0.02, 0).half(0, 0.16, 0.08, 4).to(0.02, 0.17).to(0.045, 0.19).to(0.045, 0.23).to(-0.05, 0.25).close();
    b.soot = (_x, y) => (y < 0.12 ? 0.6 : 0.3);
    sweepInto(b, roll, [[-0.3, 0.02, 0], [-0.3, 0.02, 0.3], [0.3, 0.02, 0.3], [0.3, 0.02, 0]]);
    b.box([-0.3, 0.03, -0.02], [0.3, 0.26, 0.3]);
    rosetteInto(b, 0, 0.13, 0.36, 0.1, 0.09, 5);
    // Seen from the top of the front steps, ten metres below.
    return seenAt(b.build(), { eyes: -10, out: 5, wall: true });
  });
}

// --- The medallions -----------------------------------------------------------------------------

/** Radii and heights of a medallion's ring from the wall over its rim and down to the sunk field. */
const RIM: readonly Vec2[] = [[0.955, 0], [0.955, 0.075], [0.915, 0.12], [0.865, 0.1], [0.85, 0.045], [0.715, 0.045], [0.7, 0.085], [0.665, 0.08], [0.65, 0.035]];
const FIELD = 0.035;

/** A head in profile facing +X, by levels from the neck to the crown: height, where its front and back lie, and how far it stands out at six places between. */
const PROFILE: readonly (readonly [y: number, front: number, back: number, z: readonly number[]])[] = [
  [-0.38, 0.1, -0.18, [0.02, 0.05, 0.07, 0.075, 0.055, 0.02]], [-0.27, 0.035, -0.14, [0.03, 0.055, 0.07, 0.075, 0.055, 0.02]], [-0.232, 0.13, -0.125, [0.035, 0.075, 0.085, 0.09, 0.065, 0.02]],
  [-0.195, 0.166, -0.135, [0.04, 0.09, 0.1, 0.105, 0.085, 0.02]], [-0.15, 0.152, -0.155, [0.03, 0.075, 0.1, 0.12, 0.1, 0.02]], [-0.12, 0.173, -0.17, [0.04, 0.085, 0.105, 0.125, 0.105, 0.02]],
  [-0.1, 0.16, -0.178, [0.02, 0.065, 0.1, 0.125, 0.11, 0.02]], [-0.08, 0.178, -0.185, [0.04, 0.085, 0.105, 0.125, 0.115, 0.02]], [-0.05, 0.17, -0.2, [0.03, 0.08, 0.11, 0.13, 0.12, 0.02]],
  [-0.03, 0.215, -0.21, [0.035, 0.09, 0.11, 0.135, 0.125, 0.02]], [0.02, 0.184, -0.225, [0.035, 0.075, 0.12, 0.14, 0.13, 0.02]], [0.055, 0.156, -0.23, [0.03, 0.045, 0.075, 0.13, 0.135, 0.02]],
  [0.085, 0.17, -0.235, [0.04, 0.1, 0.112, 0.125, 0.135, 0.02]], [0.145, 0.158, -0.232, [0.035, 0.085, 0.11, 0.13, 0.13, 0.02]], [0.205, 0.12, -0.205, [0.03, 0.08, 0.1, 0.12, 0.112, 0.02]], [0.262, 0, -0.1, [0.02, 0.05, 0.055, 0.055, 0.045, 0.02]],
];
const ACROSS = [0, 0.1, 0.27, 0.5, 0.76, 1] as const;

/** Hair, a beard or a cap as one rounded mass: its middle, its outline (counter-clockwise, drawn facing +X), how far its rim and its middle stand out, and the depth of its strands. */
interface Mass {
  readonly at: Vec2;
  readonly outline: readonly Vec2[];
  readonly rim: number;
  readonly rise: number;
  readonly strands: number;
}
interface Portrait {
  /** Which way he looks: north or south in profile, or 0 full face. */
  readonly facing: 1 | 0 | -1;
  /** Half the width of a full face. */
  readonly broad?: number;
  readonly masses: readonly Mass[];
}
/** The right half of an outline that is the same on both sides, from its foot up to its crown, made whole. */
const both = (half: readonly Vec2[]): readonly Vec2[] => [...half, ...half.map(([x, y]) => [-x, y] as const).reverse()];

/** South to north, two beside each arch, about the middle of the head, 0.13 m over the medallion's. */
const PORTRAITS: readonly Portrait[] = [
  { facing: 1, masses: [
    { at: [-0.14, 0], rim: 0.05, rise: 0.165, strands: 0.012, outline: [[0.09, 0.16], [0.02, 0.24], [-0.08, 0.275], [-0.18, 0.25], [-0.25, 0.17], [-0.28, 0.05], [-0.285, -0.08], [-0.28, -0.21], [-0.25, -0.33], [-0.19, -0.38], [-0.12, -0.36], [-0.075, -0.26], [-0.065, -0.14], [-0.05, -0.03], [0, 0.06], [0.055, 0.11]] },
    { at: [-0.05, 0.22], rim: 0.09, rise: 0.185, strands: 0, outline: [[0.2, 0.145], [0.205, 0.19], [0.14, 0.255], [0.02, 0.305], [-0.12, 0.315], [-0.24, 0.275], [-0.305, 0.19], [-0.27, 0.15], [-0.14, 0.175], [0.04, 0.16]] },
  ] },
  { facing: -1, masses: [
    { at: [-0.12, 0.13], rim: 0.055, rise: 0.165, strands: 0.012, outline: [[0.115, 0.2], [0.06, 0.265], [-0.03, 0.295], [-0.13, 0.285], [-0.21, 0.23], [-0.26, 0.14], [-0.27, 0.03], [-0.25, -0.08], [-0.2, -0.15], [-0.14, -0.13], [-0.09, -0.05], [-0.06, 0.05], [-0.01, 0.12], [0.06, 0.155]] },
    { at: [0.05, -0.2], rim: 0.05, rise: 0.15, strands: 0.012, outline: [[0.17, -0.2], [0.13, -0.165], [0.08, -0.15], [0.03, -0.09], [-0.03, 0], [-0.07, 0], [-0.1, -0.08], [-0.09, -0.18], [-0.04, -0.27], [0.03, -0.34], [0.1, -0.375], [0.155, -0.33], [0.18, -0.26], [0.185, -0.22]] },
  ] },
  { facing: 0, masses: [
    { at: [0, 0.05], rim: 0.05, rise: 0.12, strands: 0.014, outline: both([[0.09, -0.3], [0.17, -0.36], [0.25, -0.3], [0.27, -0.18], [0.255, -0.05], [0.245, 0.08], [0.215, 0.19], [0.14, 0.265], [0.05, 0.285]]) },
    { at: [0, -0.2], rim: 0.11, rise: 0.2, strands: 0.012, outline: both([[0.03, -0.385], [0.085, -0.34], [0.125, -0.25], [0.14, -0.14], [0.125, -0.06], [0.085, -0.1], [0.035, -0.115]]) },
  ] },
  { facing: 0, broad: 0.17, masses: [
    { at: [0, 0.02], rim: 0.04, rise: 0.12, strands: 0.022, outline: both([[0.07, -0.2], [0.13, -0.235], [0.19, -0.2], [0.235, -0.215], [0.255, -0.15], [0.3, -0.135], [0.295, -0.07], [0.33, -0.03], [0.305, 0.03], [0.325, 0.09], [0.28, 0.13], [0.22, 0.2], [0.08, 0.25]]) },
    { at: [0, 0.225], rim: 0.13, rise: 0.185, strands: 0, outline: both([[0.13, 0.15], [0.26, 0.135], [0.295, 0.17], [0.27, 0.23], [0.17, 0.285], [0.05, 0.31]]) },
  ] },
  { facing: 1, masses: [
    { at: [-0.12, 0.13], rim: 0.055, rise: 0.16, strands: 0.012, outline: [[0.115, 0.2], [0.05, 0.265], [-0.04, 0.29], [-0.14, 0.275], [-0.21, 0.22], [-0.255, 0.13], [-0.26, 0.03], [-0.235, -0.07], [-0.19, -0.14], [-0.14, -0.1], [-0.1, -0.02], [-0.065, 0.07], [-0.01, 0.13], [0.06, 0.16]] },
    { at: [0.13, -0.24], rim: 0.05, rise: 0.125, strands: 0.008, outline: [[0.2, -0.24], [0.175, -0.195], [0.12, -0.18], [0.07, -0.18], [0.04, -0.21], [0.07, -0.26], [0.12, -0.3], [0.185, -0.345], [0.205, -0.31], [0.205, -0.27]] },
  ] },
  { facing: -1, masses: [
    { at: [-0.18, 0], rim: 0.045, rise: 0.14, strands: 0.01, outline: [[-0.1, 0.03], [-0.13, 0.09], [-0.19, 0.115], [-0.24, 0.08], [-0.26, 0], [-0.245, -0.09], [-0.2, -0.17], [-0.15, -0.18], [-0.115, -0.1], [-0.1, -0.03]] },
    { at: [0.04, -0.22], rim: 0.05, rise: 0.165, strands: 0.014, outline: [[0.175, -0.2], [0.13, -0.16], [0.08, -0.145], [0.02, -0.08], [-0.04, 0.02], [-0.085, 0.01], [-0.12, -0.08], [-0.11, -0.2], [-0.06, -0.3], [0.01, -0.38], [0.09, -0.43], [0.16, -0.4], [0.2, -0.32], [0.195, -0.25]] },
  ] },
];

/** One mass, its strands running from its middle to its rim. On a head in profile the rim stands higher where it crosses the cheek and the temple. */
function massInto(b: CarvedBuilder, { at: [cx, cy], outline, rim, rise, strands }: Mass, facing: number): void {
  const s = facing === -1 ? -1 : 1;
  const loop = s === 1 ? outline : outline.map(([x, y]) => [-x, y] as const).reverse();
  lensInto(b, loop.length, [0.5, 0.82, 1], (k, t) => {
    const [x, y] = loop[k] ?? [0, 0];
    const edge = rim + (facing !== 0 && s * x > -0.2 && s * x < 0.135 && y < 0.2 && y > -0.22 ? 0.065 : 0);
    const comb = t > 0.6 ? (k % 2 === 0 ? strands : -strands) : 0;
    return v3(s * cx + (x - s * cx) * t, cy + (y - cy) * t, edge + (rise - edge) * Math.sqrt(1 - t ** 3) + comb);
  }, -0.02, { gain: 0.8 });
}

/** The shoulders from the neck to the curved cut below, which stands out over the ring; the cloth's folds fall across the breast. */
function bustInto(b: CarvedBuilder, facing: number): void {
  const columns = 10;
  const levels: readonly Vec2[] = [[0, 0.12], [0.3, 0.14], [0.65, 0.115], [1, 0.06]];
  const lean = facing === 0 ? 1 : -facing;
  slabInto(b, levels.map(([t, z], j) => Array.from({ length: columns + 1 }, (_, i) => {
    const a = (-150 + (120 * i) / columns) * (Math.PI / 180);
    const [x, y] = [0.655 * Math.cos(a), 0.655 * Math.sin(a)];
    const shoulder = -0.12 - 0.5 * Math.abs(x) ** 1.7;
    const fold = j > 0 && j < 3 ? ((i + lean * j + 20) % 2 === 0 ? 0.016 : -0.018) : 0;
    return v3(x * (1 - 0.06 * t), y + (Math.max(shoulder, y + 0.09) - y) * t, FIELD + z + fold);
  })), FIELD - 0.02);
}

function portraitInto(b: CarvedBuilder, { facing, broad, masses }: Portrait): void {
  bustInto(b, facing);
  const mark = b.vertexCount;
  const s = facing === -1 ? -1 : 1;
  if (facing === 0) {
    runInto(b, [[0, -0.1, 0, 0.1], [0, -0.23, 0, 0.105], [0, -0.33, -0.03, 0.13], [0, -0.44, -0.08, 0.13]], ROUND);
    const place = new THREE.Matrix4().makeTranslation(0, 0, 0.05);
    maskInto(b, FACE.filter((_, k) => k !== 2 && k !== 6 && k !== 10), broad ?? 0.145, 0.225, 0.16, place);
    eyesInto(b, broad ?? 0.145, 0.225, 0.16, place);
  } else {
    const rows = PROFILE.map(([y, front, back, z]) => ACROSS.map((u, k) => v3(s * (front + (back - front) * u), y, z[k] ?? 0)));
    slabInto(b, s === 1 ? rows.map((row) => [...row].reverse()) : rows, -0.02, { gain: 0.8 });
    studInto(b, v3(-s * 0.05, 0.01, 0.125), X, Y, 0.032, 0.055, 0.03, 6, { sink: 0.03 });
  }
  for (const mass of masses) massInto(b, mass, facing);
  b.transform(mark, new THREE.Matrix4().makeTranslation(0, 0.13, FIELD));
}

/** All six medallions, each at its place (x along the wall, y up), their backs on it: one geometry, so one mesh. */
export function medallions(places: readonly Vec2[]): THREE.BufferGeometry {
  return cached('hunt-medallions', { places }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [0.14, 0.35];
    places.forEach(([x, y], i) => {
      const mark = b.vertexCount;
      const segments = 28;
      const ring = (r: number, z: number): THREE.Vector3[] => Array.from({ length: segments }, (_, k) => v3(r * Math.cos((2 * Math.PI * k) / segments), r * Math.sin((2 * Math.PI * k) / segments), z));
      carvedGridInto(b, [...RIM, [0, FIELD] as const].map(([r, z]) => ring(r, z)), { wrapU: true });
      b.soot = 0.06;
      const eggs = 52;
      for (let k = 0; k < eggs; k++) {
        const a = (2 * Math.PI * k) / eggs;
        const radial = v3(Math.cos(a), Math.sin(a), 0);
        const round = new THREE.Vector3().crossVectors(radial, v3(0, 0, 1));
        studInto(b, radial.clone().multiplyScalar(0.783).setZ(0.05), round, radial, 0.04, 0.066, 0.05, 4, { sink: 0.02 });
      }
      portraitInto(b, PORTRAITS[i % PORTRAITS.length] ?? { facing: 0, masses: [] });
      b.transform(mark, new THREE.Matrix4().makeTranslation(x, y, 0));
    });
    // Seen from the top of the front steps, right before the wall.
    return seenAt(b.build(), { eyes: 8.4, out: 3, wall: true });
  });
}

// --- The flanks' women --------------------------------------------------------------------------

/** Their height from the base's top to the slab they carry. */
export const CARYATID_H = 3.2;
/** Degrees round the body from its left side over the front to its right; from there its sides run straight back to the wall. */
const ROUND_BODY = [3, 17, 31, 45, 58, 71, 84, 97, 110, 123, 136, 149, 163, 177] as const;
const BEHIND: readonly Vec2[] = [[-1, 0.07], [-1, 0], [1, 0], [1, 0.07]];
/** The body from the hem to the neck: height, how far its middle sways from the axis, half-width, half-depth, the depth of the folds, and how far the legs part. */
const BODY: readonly (readonly [y: number, sway: number, w: number, d: number, fold: number, part: number])[] = [
  [0.12, 0, 0.33, 0.27, 0.04, 0.03], [0.4, 0.01, 0.29, 0.25, 0.034, 0.06], [0.78, 0.03, 0.27, 0.25, 0.026, 0.08], [1.05, 0.045, 0.285, 0.27, 0.022, 0.07], [1.34, 0.05, 0.315, 0.28, 0.02, 0.02],
  [1.42, 0.05, 0.345, 0.31, 0.04, 0], [1.6, 0.045, 0.335, 0.3, 0.03, 0], [1.77, 0.03, 0.285, 0.255, 0.024, 0], [1.86, 0.025, 0.24, 0.215, 0, 0], [1.93, 0.02, 0.26, 0.24, 0.022, 0], [2.1, 0.005, 0.295, 0.275, 0.016, 0],
  [2.25, 0, 0.335, 0.265, 0.012, 0], [2.36, -0.005, 0.315, 0.2, 0, 0], [2.43, -0.01, 0.2, 0.15, 0, 0], [2.49, -0.015, 0.105, 0.11, 0, 0], [2.68, -0.02, 0.09, 0.095, 0, 0],
];

/** A draped woman carrying the entablature, the raised arm on the side `hand`. Origin at the middle of her base on the wall's face, +Z out. */
export function caryatid(hand: 1 | -1): THREE.BufferGeometry {
  return cached('hunt-caryatid', { hand }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [0.12, 0.35];
    const rows = BODY.map(([y, sway, w, d, fold, part], j) => [...ROUND_BODY.map((deg, i) => {
      const a = (deg * Math.PI) / 180;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      // The free leg's knee comes forward through the cloth, a hollow parts the legs, and the overfold's hem dips between its folds.
      const knee = 0.1 * Math.exp(-(((y - 0.95) / 0.3) ** 2)) * Math.max(0, Math.cos(a - Math.PI / 2 + hand * 0.62)) ** 6;
      const between = part * Math.max(0, Math.cos(a - Math.PI / 2 - hand * 0.1)) ** 16;
      const breast = y > 2 && y < 2.3 ? 0.055 * Math.max(0, Math.cos(4 * (a - Math.PI / 4))) * Math.max(0, s) : 0;
      const ripple = i % 2 === 0 ? fold : -fold;
      return v3(-hand * sway + (w + ripple) * c, y - (j === 5 ? (i % 2 === 1 ? 0.05 : 0) + 0.12 * Math.max(0, -hand * c) : 0), 0.3 + (d + ripple + knee + breast - between) * s);
    }), ...BEHIND.map(([s, z]) => v3(-hand * sway + s * 0.98 * w, y, z))]);
    const close = (row: readonly THREE.Vector3[] | undefined): THREE.Vector3[] => (row ?? []).map((p) => v3(0, p.y, 0.15));
    carvedGridInto(b, [close(rows[0]), ...rows, close(rows.at(-1))], { wrapU: true, flip: true, soot: 0.12, gain: 0.8 });
    // Her head, a little turned, its hair rolled back from the brow and gathered behind.
    const head = new THREE.Matrix4().makeRotationY(-hand * 0.3).setPosition(-hand * 0.02, 2.79, 0.3);
    const mark = b.vertexCount;
    maskInto(b, FACE, 0.135, 0.185, 0.18);
    eyesInto(b, 0.135, 0.185, 0.18);
    for (const s of [1, -1] as const) runInto(b, [[0, 0.21, 0.06, 0.05], [0.1, 0.185, 0.07, 0.07], [0.16, 0.07, 0.03, 0.075], [0.15, -0.05, -0.02, 0.055], [0.08, -0.12, -0.08, 0.04]], STRANDS, s);
    b.soot = 0.12;
    studInto(b, v3(0, 0.05, -0.05), X, v3(0, 0.6, 0.8), 0.19, 0.2, 0.24, 8, { sink: 0.1 });
    studInto(b, v3(0, 0.05, -0.05), v3(-1, 0, 0), Y, 0.18, 0.2, 0.16, 8, { sink: 0.08, backShows: true });
    b.transform(mark, head);
    b.box([-0.2, 2.98, 0.02], [0.18, 3.08, 0.46]);
    b.box([-0.3, 3.07, 0], [0.3, CARYATID_H, 0.52]);
    b.box([-0.42, 0, 0], [0.42, 0.13, 0.62]);
    // One arm up with its hand at the head, one bent across the waist, holding the mantle that hangs from it.
    runInto(b, [[0.24, 2.27, 0.3, 0.1], [0.36, 2.35, 0.35, 0.095], [0.49, 2.5, 0.38, 0.08], [0.545, 2.58, 0.37, 0.08], [0.46, 2.72, 0.33, 0.066], [0.28, 2.92, 0.3, 0.05], [0.18, 2.98, 0.3, 0.05]], ROUND, hand);
    runInto(b, [[0.25, 2.28, 0.3, 0.1], [0.36, 2.16, 0.33, 0.09], [0.43, 1.98, 0.37, 0.08], [0.43, 1.9, 0.41, 0.078], [0.3, 1.87, 0.53, 0.062], [0.15, 1.92, 0.58, 0.045], [0.07, 1.95, 0.58, 0.045]], ROUND, hand === 1 ? -1 : 1);
    runInto(b, [[0.42, 1.93, 0.36, 0.06], [0.43, 1.6, 0.35, 0.095], [0.42, 1.1, 0.32, 0.11], [0.4, 0.72, 0.3, 0.05]], STRANDS, hand === 1 ? -1 : 1);
    // A fold of the mantle crosses from the shoulder to the hip.
    runInto(b, [[0.2, 2.3, 0.5, 0.03], [0.08, 2.12, 0.57, 0.05], [-0.1, 1.86, 0.54, 0.05], [-0.26, 1.68, 0.52, 0.04]], STRANDS, hand);
    for (const s of [-1, 1] as const) runInto(b, [[0.13, 0.17, 0.4, 0.06], [0.135, 0.17, 0.53, 0.06], [0.14, 0.15, 0.61, 0.035]], ROUND, s);
    // Seen from the top of the front steps, seven metres below; it is placed a tenth larger (./sculpture.ts).
    return against(seenAt(b.build(), { eyes: -7.3, out: 8.6, wall: true }), ['-z', 0]);
  });
}
