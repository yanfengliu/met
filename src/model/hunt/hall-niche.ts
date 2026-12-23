/**
 * The gabled niche in the nave face of each of the Great Hall's four centre piers, and the medallion over it (P1, Daderot 2020, read with its solved camera:
 * docs/research/interior-images.md #P1). The niche is cut into the pier under a round head and holds an urn of flowers over a deep shelf. Strips on pedestals
 * beside it carry two tall consoles, and these an entablature that breaks forward over them, under a gable that is open at its foot: a scrolled keystone
 * rises from the arch into the gap, and a shell fills the field. A ledge as high as the pedestals' caps runs round the pier's arm. Units metres; the origin
 * is on the floor in the plane of the pier's face, +Z toward the nave. Heights are P1's, stretched by 1.8% as this model's storey is.
 */
import * as THREE from 'three';

import { MeshBuilder, ProfilePen, type V2, type V3 } from '../lib/index.js';
import { latheInto, sweepInto } from '../lib/sweep.js';
import { SECOND, MAIN } from './dims.js';
import { against, arc, archSweep, capPlan, lazy, offsetPlan, plate, pruned } from './hall-build.js';
import { boss, bracket, leaf } from './hall-carving.js';
import { coil } from './hall-column.js';
import { PIER } from './hall-dims.js';

/** The niche: half its width, the shelf that is its floor, its crown, how deep it is cut into the pier, and how far the moulding round it and the shelf stand out. */
export const HALL_NICHE = { half: 0.55, sill: 1.43, crown: 3.77, depth: 0.75, front: 0.05, shelf: 0.34 } as const;
const SPRINGING = HALL_NICHE.crown - HALL_NICHE.half;

/** The moulded foot of the piers and of the walls between them, as (projection, height over the floor): a plain course under a roll and a small ogee (P1 at the jambs). */
export const BASE_PROFILE: readonly V2[] = new ProfilePen(0.08, 0)
  .to(0.08, 0.205).to(0.066, 0.211)
  .half(-0.004, 0.055, 0.014, 2)
  .to(0.046, 0.272).to(0.046, 0.282)
  .cyma(-0.046, 0.036, 'reversa', 2)
  .open().points;
/** The ledge round the centre piers' arms, the jambs and the niches' pedestals, 1.2 m up: a hollow, a bead, a plain face and a slope over it (P1). */
export const LEDGE: readonly V2[] = [[0, 0.905], [0.02, 0.925], [0.046, 0.985], [0.052, 1.02], [0.04, 1.03], [0.076, 1.038], [0.076, 1.18], [0, 1.235]];

/** The strips beside the niche: their inner and outer edges, and how far they stand out. */
const STRIP = { near: 0.57, far: 0.9, proud: 0.03 } as const;
/** The moulding round the niche: its inner line at the jambs, and its width. */
const RING = { lip: HALL_NICHE.half - 0.006, wide: 0.13 } as const;
/** Over the floor: the consoles' heads, the architrave's top, the blocks' and the cornice's over them, and the gable's peak; and the gable's fall to a metre. */
const HEAD = 4.03;
const ARCHITRAVE = 4.18;
const CORNICE = 4.602;
const PEAK = 5.39;
const FALL = 0.5226;

const lifted = (points: readonly V2[], out: number): V2[] => points.map(([d, y]) => [d + out, y]);

/** As `against`, on a front that breaks forward and back: it runs from the wall on the left round to the wall on the right. */
function breaking(b: MeshBuilder, front: readonly V2[], profile: readonly V2[]): void {
  sweepInto(b, { points: profile, closed: false }, front.map(([x, z]): V3 => [x, 0, z]));
  for (const [end, up] of [[profile[0], false], [profile.at(-1), true]] as const) {
    if (end === undefined) continue;
    capPlan(b, offsetPlan(front, end[0]).map(([x, z], i): V2 => [x, i % (front.length - 1) === 0 ? (front[i]?.[1] ?? z) : z]), end[1], up);
  }
}

/** A coil on each cheek of a console `wide` across, about (`out`, `y`): it winds in from the wall over the front. */
function cheeks(b: MeshBuilder, x: number, wide: number, out: number, y: number, r: number): void {
  const up = new THREE.Vector3(0, 1, 0);
  for (const s of [1, -1] as const) {
    const mark = b.vertexCount;
    coil(b, r, s > 0 ? -1 : 1, 11, [0.3, 1.6]);
    const off = new THREE.Vector3(s, 0, 0);
    b.transform(mark, new THREE.Matrix4().makeBasis(up.clone().cross(off), up, off).setPosition(x + (s * wide) / 2, y, out));
  }
}

/** A console's side as (out from the pier's face, up): a small volute with a leaf's tip under it, a plain shank, a leaf that hangs from the great volute, and that. */
const CONSOLE: readonly V2[] = [
  [-0.01, 2.74], [0.075, 2.755], [0.112, 2.83], ...arc(0.075, 2.985, 0.125, 0.125, -Math.PI / 3, Math.PI / 3, 4), [0.082, 3.15], [0.085, 3.42],
  [0.13, 3.455], [0.235, 3.475], [0.262, 3.55], [0.205, 3.66], ...arc(0.125, 3.84, 0.175, 0.175, -Math.PI / 4.5, Math.PI / 2.6, 6), [0.19, HEAD - 0.012], [0.19, HEAD + 0.005], [-0.01, HEAD + 0.005],
];
const KEYSTONE: readonly V2[] = [
  [-0.01, HALL_NICHE.crown - 0.03], [0.07, HALL_NICHE.crown - 0.03], [0.082, 3.84], [0.105, 3.92], ...arc(0.155, 4.02, 0.1, 0.1, -Math.PI / 1.9, Math.PI / 1.8, 7), [0.07, 4.17], [-0.01, 4.17],
];

/** A strip on its pedestal, and the console on it, on the side `s` of the niche. */
function side(b: MeshBuilder, s: 1 | -1): void {
  const [x0, x1] = s < 0 ? [-STRIP.far, -STRIP.near] : [STRIP.near, STRIP.far];
  const foot = new ProfilePen(0.046, 1.205).to(0.046, 1.3).cyma(-0.046, 0.085, 'reversa', 2).open().points;
  against(b, x0, x1, STRIP.proud, [...lifted(BASE_PROFILE, 0.02), ...lifted(LEDGE.slice(0, -1), 0.02), ...foot, [0, HALL_NICHE.sill - 0.005]]);
  // Over its pedestal the strip starts at the edge of the niche's moulding, which covers the rest of it, and ends behind the console.
  const near = RING.lip + RING.wide;
  against(b, Math.min(s * near, s * STRIP.far), Math.max(s * near, s * STRIP.far), STRIP.proud, [[0, HALL_NICHE.sill - 0.01], [0, 2.9]]);
  const [x, wide] = [(x0 + x1) / 2, x1 - x0];
  bracket(b, CONSOLE, wide, new THREE.Matrix4().makeTranslation(x, 0, 0));
  cheeks(b, x, wide, 0.125, 3.84, 0.165);
  const mark = b.vertexCount;
  for (const k of [-1, 0, 1]) boss(b, k * 0.115, 0, 0.062, 0.115, 0.045, -0.3 * k, 6);
  b.transform(mark, new THREE.Matrix4().makeTranslation(x, 3.57, 0.232));
  // The entablature over it: a plain frieze with a sunk panel on its outer cheek, and the gable's level cornice.
  const z = 0.205;
  against(b, x0, x1, z, [[0, ARCHITRAVE - 0.005], [0, 4.415], [0.03, 4.42], [0.075, 4.435], [0.075, 4.46], [0.17, 4.47], [0.17, 4.54], [0.2, 4.548], [0.232, 4.585], [0.232, CORNICE]]);
  const panel = b.vertexCount;
  const [y0, y1] = [ARCHITRAVE + 0.005, 4.415];
  plate(b, [[0, y0], [z, y0], [z, y1], [0, y1]], [[[0.03, y0 + 0.035], [z - 0.035, y0 + 0.035], [z - 0.035, y1 - 0.03], [0.03, y1 - 0.03]]], 0, 0.014, false);
  // Drawn with x out from the pier: turned onto the cheek it keeps its face outward.
  b.transform(panel, new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -s), new THREE.Vector3(0, 1, 0), new THREE.Vector3(s, 0, 0)).setPosition(s * STRIP.far, 0, s > 0 ? z : 0));
  // The ledge along the pier's own faces, from the arm's root to the pedestal.
  const run: V3[] = [[s * PIER.nave, 0, -PIER.proud - 0.01], [s * PIER.nave, 0, 0], [s * (STRIP.near + 0.1), 0, 0]];
  sweepInto(b, { points: LEDGE, closed: false }, s < 0 ? run : run.reverse());
}

/** The gable's slopes, steps of one raking cornice as (half its width, how far under the peak, how high, how far out). */
const RAKES = [[1.263, 0, 0.045, 0.484], [1.235, 0.04, 0.1, 0.452], [1.15, 0.135, 0.03, 0.4], [1.08, 0.16, 0.07, 0.35], [1, 0.225, 0.09, 0.3]] as const;

/** The shell in the gable's field: ribs from its foot over a half round, closed below. */
function shell(b: MeshBuilder): void {
  const [y, z, steps] = [4.3, 0.026, 16];
  const point = (k: number, r: number, out: number): THREE.Vector3 => {
    const a = Math.PI * (0.06 + (0.88 * k) / steps);
    return new THREE.Vector3(-r * Math.cos(a), y + r * Math.sin(a), out);
  };
  const ridge = (k: number, high: number, low: number): number => (k % 2 === 0 ? low : high);
  const row = (r: (k: number) => number, out: (k: number) => number): THREE.Vector3[] => Array.from({ length: steps + 1 }, (_, k) => point(k, r(k), out(k)));
  const rows = [row(() => 0, () => 0.17), row(() => 0.2, (k) => ridge(k, 0.17, 0.14)), row(() => 0.4, (k) => ridge(k, 0.12, 0.07)), row((k) => ridge(k, 0.53, 0.485), () => z)];
  b.grid(rows, { flat: true });
  for (const k of [0, steps]) {
    const edge = [...rows.map((r) => r[k] ?? new THREE.Vector3()), new THREE.Vector3(0, y, z)];
    b.polygon(k === 0 ? edge : edge.reverse());
  }
}

/** The medallion's middle over the floor, and its radius. */
const MEDALLION = { y: SECOND + 0.79 - MAIN, r: 0.725 } as const;

/** Everything on the pier's nave face; ./hall-piers.ts cuts the niche itself. Every part is open where it stands on another. */
export const aedicule = lazy(() => {
  const b = new MeshBuilder();
  const { half, sill, shelf, front } = HALL_NICHE;
  for (const s of [-1, 1] as const) side(b, s);
  // The shelf, two plain bands with a hollow between them, on a block with a foot of its own.
  against(b, -half - 0.025, half + 0.025, shelf, [[-0.045, 1.3], [-0.045, 1.35], [-0.06, 1.355], [-0.06, 1.375], [-0.01, 1.395], [0, 1.4], [0, sill]]);
  against(b, -0.5, 0.5, 0.25, [[0.06, 0], [0.06, 0.255], [0.045, 0.262], [0.058, 0.3], [0.045, 0.345], [0.03, 0.352], [0.03, 0.38], [0.012, 0.405], [0, 0.45], [0, 1.31]]);
  // The moulding round the niche goes straight down to small blocks on the shelf.
  const ring = b.vertexCount;
  const { lip, wide } = RING;
  archSweep(b, { points: [[wide, -0.01], [wide, 0.036], [0.122, front], [0.1, front], [0.092, 0.036], [0.045, 0.032], [0.036, front - 0.004], [0.01, front - 0.004], [0, 0.034], [0, -0.01]], closed: false },
    { inner: [lip, lip], outer: [lip + wide, lip + wide] }, wide, 14, { stilt: SPRINGING - sill });
  b.transform(ring, new THREE.Matrix4().makeTranslation(0, SPRINGING, 0));
  for (const s of [-1, 1]) against(b, Math.min(s * 0.532, s * 0.69), Math.max(s * 0.532, s * 0.69), 0.066, [[0, sill - 0.01], [0, sill + 0.07], [-0.02, sill + 0.11]]);
  bracket(b, KEYSTONE, 0.28, new THREE.Matrix4());
  cheeks(b, 0, 0.28, 0.155, 4.02, 0.095);
  // The architrave, which stands back between the consoles.
  const [out, back] = [0.22, 0.07];
  breaking(b, [[-STRIP.far, -0.01], [-STRIP.far, out], [-STRIP.near, out], [-STRIP.near, back], [STRIP.near, back], [STRIP.near, out], [STRIP.far, out], [STRIP.far, -0.01]],
    [[0, HEAD], [0, HEAD + 0.055], [0.01, HEAD + 0.06], [0.01, HEAD + 0.095], [0.035, HEAD + 0.12], [0.035, ARCHITRAVE]]);
  for (const [w, under, high, proud] of RAKES) {
    const [peak, low] = [PEAK - under, PEAK - under - FALL * w];
    plate(b, [[-w, low], [-w, low - high], [0, peak - high], [w, low - high], [w, low], [0, peak]], [], -0.01, proud, false);
  }
  plate(b, [[-STRIP.near, 4.17], [STRIP.near, 4.17], [STRIP.near, CORNICE - 0.01], [1.02, CORNICE - 0.01], [0, PEAK - 0.28], [-1.02, CORNICE - 0.01], [-STRIP.near, CORNICE - 0.01]], [], -0.01, 0.025, false);
  shell(b);
  // Leaves gathered at the shell's foot.
  for (const s of [-1, 1]) for (const [x, y, long, turn] of [[0.06, 4.265, 0.3, 1.5], [0.24, 4.25, 0.34, 1.25], [0.4, 4.28, 0.27, 0.75]] as const) leaf(b, s * x, y, 0.02, long, 0.065, 0.1, -s * turn);
  // The medallion: a plain disc deep in a rounded ring.
  const mark = b.vertexCount;
  const k = MEDALLION.r;
  latheInto(b, new ProfilePen(k, -0.01).to(k, 0.05).half(-0.27 * k, 0, 0.12, 5).to(0.71 * k, 0.03).to(0.64 * k, 0.03).to(0.62 * k, 0.09).to(0.3 * k, 0.115).to(0, 0.12).open(), { segments: 30 });
  b.transform(mark, new THREE.Matrix4().makeTranslation(0, MEDALLION.y, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  return pruned(b.build());
});
