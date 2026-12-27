/**
 * The mouldings over the order: the main cornice with its dentils and lamps (its brackets are in ./brackets.ts), and the attic's cornice with its small ones.
 * The lamp mouths sit behind the centres of the rosettes. Four hang on each break's front. The facing return of the outer north pair has none
 * (exterior-images.md #4, #22 and #23). The south side repeats that arrangement by inference.
 * Evidence: Schneider 2019 (front-axis, zoomed), each height read at its own depth, and each projection from how far a break's end stands out in the picture:
 * an architrave of two bands whose cap stands 0.23 m out (its mouldings: Epicgenius 2023, frame 31); dentils 0.196 m apart, 0.375 m out; modillions 0.45 m wide and 0.98 m apart with a square coffer
 * and a rosette between each two; the gutter's edge 1.43 m out; the attic's dentils 0.19 m apart. Epicgenius 2023 (frame 31, a break's south end square on) for what lies over
 * the soffit, in shares of its height: the corona three tenths, a fillet a tenth, a round a sixth, a hollow three tenths and the rim an eighth.
 * PerpetualTraveler 2022 (entrance-up) for the soffits. The attic steps forward 0.45 m over each pair of columns: its cornice stands 0.8 % higher there in
 * the photograph.
 * Soot is dirt only: the gutter and its top, which stay wet, are near black in full sun; the corona below them is streaked; the soffit, its brackets and
 * rosettes, which rain never washes, are brown with it (entrance-up: far darker than the dentils beside them); the frieze is nearly clean.
 */
import * as THREE from 'three';

import { friezeProfile, MeshBuilder, ProfilePen, stackProfiles, type Profile, type V3 } from '../lib/index.js';
import { cached } from '../lib/cache.js';
import { latheInto, sweepInto } from '../lib/sweep.js';
import { CarvedBuilder, ogee } from './carve.js';
import { ARCHITRAVE_TOP_Y, ATTIC_CORNICE_BOTTOM_Y, ATTIC_CORNICE_TOP_Y, BLOCK, BREAK_RUNS, COLUMN_TOP_Y, COLUMN_Z, CORNICE_H, CORNICE_P, CORNICE_TOP_Y, CORONA_P, CREST_D, CREST_FOOT_Y, CREST_PARAPET_Y, FRIEZE_TOP_Y, PAIR_X, WALL_Z } from './dims.js';
import { sweepSooted } from './hollow.js';
import type { Vec2 } from './relief.js';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);

/** The dentils, the modillions and the coffers, in metres up from the cornice's foot and out from the wall. */
const DENTIL = { pitch: 0.196, w: 0.135, y0: 0.215, y1: 0.4, d: 0.2, reach: 0.175 } as const;
export const MODILLION = { pitch: 0.98, w: 0.45, h: 0.43, d: 0.46, reach: 0.7, y: 0.92 } as const;
/** Where the middle of the soffit between two modillions lies, out from the frieze. */
export const COFFER_D = 0.825;

/** From the frieze: a fillet and a round, the dentils' bed with a bar half way out across their gaps, an ovolo, the modillions' band, the soffit, the corona, which leans back a little, a fillet, a round, and the gutter's hollow and rim, whose top slopes back up to the wall. */
const mainProfile = (): Profile => {
  const [H, P, C] = [CORNICE_H, CORNICE_P, CORONA_P];
  return new ProfilePen(0, 0)
    .to(0.03, 0).to(0.03, 0.05).to(0.015, 0.052).to(0.015, 0.064).to(0.05, 0.066).quarter(0.13, 0.1, true, 2).to(DENTIL.d, 0.17).to(DENTIL.d, 0.318).to(0.28, 0.32).to(0.28, 0.388).to(DENTIL.d, 0.39).to(DENTIL.d, 0.407)
    .to(0.383, 0.41).to(0.385, 0.413).to(0.385, 0.435).quarter(0.055, 0.05, true, 2).to(MODILLION.d, 0.49).to(MODILLION.d, MODILLION.y).to(C - 0.03, MODILLION.y).to(C - 0.02, 0.935)
    .to(C, 0.935).to(C - 0.012, 1.177).to(C + 0.028, 1.183).to(C + 0.028, 1.257).to(C + 0.03, 1.262).quarter(0.062, 0.118, true, 3).to(C + 0.07, 1.383).to(C + 0.07, 1.397).to(C + 0.108, 1.402)
    .quarter(P - 0.012 - C - 0.108, 0.224, false, 4).to(P, 1.63).to(P, 1.7).to(P - 0.02, 1.712).to(0.9, 1.725).to(0, H)
    .close();
};

/** The architrave of a break: a band, a row of beads in a black slot, a second band, a fillet, a leaf moulding that hangs a little over it, and the cap. */
const architrave = (): Profile => {
  const H = ARCHITRAVE_TOP_Y - COLUMN_TOP_Y;
  const { bead: [b0, b1], leaf: [l0, l1] } = BREAK_RUNS;
  const pen = new ProfilePen(0, 0)
    .to(0.02, 0).to(0.02, b0 - 0.008).to(0.034, b0 + 0.002).to(0.053, b0 + 0.011).to(0.065, b0 + 0.027).to(0.068, b0 + 0.042).to(0.063, b0 + 0.058).to(0.049, b1 - 0.002).to(0.048, b1 + 0.004)
    .to(0.07, b1 + 0.01).to(0.07, l0 - 0.07).to(0.092, l0 - 0.068).to(0.092, l0 - 0.004).to(0.11, l0);
  return ogee(pen, l1 - l0, 0.09, false, 6).to(0.212, l1 + 0.001).to(0.212, l1 + 0.004).to(0.232, l1 + 0.01).to(0.232, H - 0.02).to(0.2, H).to(0, H).close();
};

/** Soot on it by height over the capitals: it is nearly clean but for the slots over its two carved runs, and dust on its cap. */
function architraveSoot(y: number): number {
  const over = y - (ARCHITRAVE_TOP_Y - COLUMN_TOP_Y);
  if (over > -0.01 && over < 0.01) return 0.4;
  return [BREAK_RUNS.bead[1], BREAK_RUNS.leaf[1]].some((top) => y > top + 0.0005 && y < top + 0.007) ? 0.95 : 0.06;
}

/** Soot on the main cornice by height over its foot: black on the gutter and its top, grey streaks on the corona, brown where rain never comes. */
function mainSoot(y: number): number {
  // The rim is worn a little paler than the wet hollow under it, which is paler again toward its foot, where the light falls on it.
  if (y > 1.627) return y > 1.71 ? 0.97 : 0.88;
  if (y > 1.4) return y > 1.5 ? 0.97 : 0.9;
  if (y > 1.381) return 1;
  if (y > 1.258) return 0.88;
  // One narrow line of cleaner stone runs under the round, then a black one, then the corona, a third to a half as light as the frieze (Schneider 2019 at full size).
  if (y > 1.181) return 0.53;
  if (y > 1.17) return 0.95;
  if (y > 0.93) return 0.68;
  if (y > 0.488) return y > 0.9 ? 0.92 : 0.2;
  if (y > 0.4115) return 0.25;
  // The dentils are rinsed. In their gaps a bar shows between two black slots, over a bed that is paler toward its foot (Epicgenius 2023, frame 31).
  if (y > 0.389 || (y > 0.285 && y < 0.319)) return 1;
  return y > 0.319 ? 0.68 : y > 0.169 ? 0.42 : y > 0.051 && y < 0.065 ? 0.9 : 0.2;
}

/**
 * The main cornice along `path`, its dentils cut in. The path runs at the section's foot. A `whole` one is a break of the entablature about x = 0:
 * architrave and frieze under the cornice, and the soffit over the pair of columns.
 */
export function mainCornice(path: readonly V3[], whole = false): THREE.BufferGeometry {
  return cached('hunt-main-cornice', { path, whole }, () => {
    const b = new CarvedBuilder();
    const below = whole ? FRIEZE_TOP_Y - COLUMN_TOP_Y : 0;
    const profile = whole ? stackProfiles([architrave(), friezeProfile({ height: FRIEZE_TOP_Y - ARCHITRAVE_TOP_Y, projection: 0.02 }), mainProfile()]) : mainProfile();
    b.joints = whole ? 'uprightRun' : 'upright';
    b.soot = (_x, y) => (y < below ? architraveSoot(y) : mainSoot(y - below));
    // Its ends stand on a wall or on the next stretch, and its back on the wall or on the break's own block.
    sweepSooted(b, profile, path, { caps: false, omit: [-1], wall: 0, reach: 0.2, line: 0.025 });
    b.joints = 'none';
    if (whole) {
      // The break is solid behind its moulding, from the soffit up to the level top on which the uncarved block stands: a hollow would stand dark in the traced light.
      const [first, last] = [path[0] ?? [0, 0, 0], path.at(-1) ?? [0, 0, 0]];
      const front = Math.max(...path.map(([, , z]) => z));
      const top = below + CORNICE_H;
      b.soot = 0.85;
      b.box([first[0], SOFFIT_H, Math.min(first[2], last[2])], [last[0], top, front], ['-x', '+x', '-y', '-z', '+z']);
      soffitInto(b, last[0], front);
    }
    b.soot = 0.03;
    for (const { m, corner } of runOf(path, DENTIL.pitch, DENTIL.d + DENTIL.reach, DENTIL.w)) {
      const mark = b.vertexCount;
      // One at a corner stands clear of the block behind it on its inner side.
      b.box([-DENTIL.w / 2, below + DENTIL.y0, DENTIL.d - 0.005], [DENTIL.w / 2, below + DENTIL.y1, DENTIL.d + DENTIL.reach], corner ? [] : ['-z']);
      b.transform(mark, m);
    }
    return b.build();
  });
}

/** Height of the lower part of the block, which holds the soffit's sunk panels. */
const SOFFIT_H = 1.15;

/** The soffit over a column pair, `half` wide each side of x = 0, its underside at y = 0 from the wall to `front`: a sunk panel under the beam between the two capitals, and behind it a deep coffer. */
function soffitInto(b: CarvedBuilder, half: number, front: number): void {
  type Rect = readonly [x0: number, z0: number, x1: number, z1: number];
  const loop = ([a, c, d, e]: Rect): Vec2[] => [[a, c], [d, c], [d, e], [a, e]];
  const inset = ([a, c, d, e]: Rect, by: number): Rect => [a + by, c + by, d - by, e - by];
  const ring = (r: Rect, y: number): THREE.Vector3[] => loop(r).map(([x, z]) => new THREE.Vector3(x, y, z));
  // [how far in, how far up] at each arris, the last the ceiling's.
  const sinks: readonly (readonly [Rect, readonly Vec2[]])[] = [
    [[-1.02, COLUMN_Z - 0.4, 1.02, COLUMN_Z + 0.4], [[0, 0], [0, 0.06], [0.07, 0.06], [0.07, 0.12], [0.13, 0.12], [0.13, 0.17]]],
    [[-2.25, 0.42, 2.25, COLUMN_Z - 0.7], [[0, 0], [0, 0.3], [0.1, 0.3], [0.1, 0.42], [0.19, 0.42], [0.19, 0.75]]],
  ];
  b.soot = 0.3;
  b.planar(loop([-half, 0, half, front]), sinks.map(([rect]) => loop(rect)), new THREE.Vector3(), X, new THREE.Vector3(0, 0, 1));
  for (const [rect, arrises] of sinks) {
    b.soot = (_x, y) => 0.36 + 0.3 * Math.min(1, y / 0.5);
    b.grid(arrises.map(([by, y]) => ring(inset(rect, by), y)), { wrapU: true, flat: true });
    const [by, y] = arrises.at(-1) ?? [0, 0];
    b.planar(loop(inset(rect, by)), [], new THREE.Vector3(0, y, 0), X, new THREE.Vector3(0, 0, 1));
  }
}

/** A lamp that hangs on a rod from the coffer over a column pair (Schneider 2019: two in each bay, their mouths 1.1 m under the capitals' tops). Origin at the soffit, y = 0. */
export function soffitLamp(): THREE.BufferGeometry {
  return cached('hunt-soffit-lamp', {}, () => {
    const b = new MeshBuilder();
    const shade = new ProfilePen(0, -1.2).to(0.085, -1.2).to(0.1, -1.19).to(0.085, -1.09).to(0.05, -1.02).to(0.02, -0.99).to(0.013, -0.98).to(0.013, 0.8).to(0, 0.8);
    latheInto(b, shade.close(), { segments: 8 });
    return b.build();
  });
}

/** Where a lamp hangs from the soffit, out from the frieze: between a coffer's rosette and the wall. */
export const LAMP_D = COFFER_D - 0.16;

/**
 * A lamp under the main cornice (Schneider 2019, zoomed: four before each break's front and one at each side; Alomía Díaz 2016, from the steps): a cream cylinder
 * 0.16 m wide with a rounded cap, close under the soffit on a short stem, its mouth 0.5 m down, open and dark. Origin at the soffit.
 */
export function corniceLamp(): THREE.BufferGeometry {
  return cached('hunt-cornice-lamp', {}, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    const ring = (sides: number, r: number, y: number): THREE.Vector3[] => Array.from({ length: sides }, (_, k) => new THREE.Vector3(r * Math.cos((2 * Math.PI * k) / sides), y, r * Math.sin((2 * Math.PI * k) / sides)));
    b.soot = 0.8;
    const stem = [ring(3, 0.045, 0), ring(3, 0.045, -0.2)];
    b.grid(stem, { wrapU: true });
    b.polygon([...(stem[0] ?? [])].reverse());
    b.polygon(stem[1] ?? []);
    // From the top of its cap to the mouth, and up inside it to a point.
    b.soot = (_x, y) => (y > -0.18 ? 0.5 : 0.04);
    b.grid([ring(8, 0, -0.165), ring(8, 0.078, -0.195), ring(8, 0.08, -0.5)], { wrapU: true });
    b.soot = (_x, y) => (y > -0.4 ? 1 : 0.6);
    b.grid([ring(8, 0.08, -0.5), ring(8, 0, -0.3)], { wrapU: true });
    return b.build();
  });
}

/**
 * Frames along a path's straight parts for a row of pieces `width` wide, evenly spaced about `pitch`, that stand out to `reach`: +X along, +Z out. At an
 * outer corner one piece stands on the corner itself, flush both ways; at an inner corner or a free end the row stops a gap short of what crosses it there.
 */
function runOf(path: readonly V3[], pitch: number, reach: number, width: number): { readonly m: THREE.Matrix4; readonly corner: boolean }[] {
  const points = path.map((p) => new THREE.Vector3(...p));
  const ways = points.slice(1).map((p, k) => p.clone().sub(points[k] ?? p).normalize());
  /** Whether the path turns outward where part `k` starts. */
  const turns = (k: number): boolean => {
    const [before, after] = [ways[k - 1], ways[k]];
    return before !== undefined && after !== undefined && before.z * after.x - before.x * after.z > 0.5;
  };
  const clear = reach + pitch - width / 2;
  return ways.flatMap((t, k) => {
    const a = points[k] ?? new THREE.Vector3();
    const [from, to] = [turns(k) ? width / 2 - reach : clear, a.distanceTo(points[k + 1] ?? a) + (turns(k + 1) ? reach - width / 2 : -clear)];
    const n = Math.max(1, Math.round((to - from) / pitch));
    const z = new THREE.Vector3().crossVectors(t, Y);
    // The next part's first piece stands on an outer corner.
    return Array.from({ length: turns(k + 1) ? n : n + 1 }, (_, i) => ({ m: new THREE.Matrix4().makeBasis(t, Y, z).setPosition(a.clone().addScaledVector(t, from + ((to - from) * i) / n)), corner: i === 0 && turns(k) }));
  });
}

/**
 * The attic's dentils, small cubes of pale stone before a black bed, a fifth of a metre apart: the one part of its cornice that is clear from the avenue
 * (Schneider 2019: a row of pale beads with black between; Haklai 2012 shows them square, the gaps a quarter of their pitch). Heights over the cornice's foot, distances from the attic's wall.
 */
const CUBE = { pitch: 0.19, w: 0.14, y0: 0.2, y1: 0.33, d: 0.12, reach: 0.17 } as const;

/**
 * The attic's crown along `path`, which runs on the attic's wall face: a bed moulding, a row of small dentils, an ovolo, a corona and a gutter, 0.93 m in
 * all; then the course the cresting stands on and the low parapet behind it, its pale coping over a line of shade (Haklai 2012, Schneider 2019).
 */
export function atticCrown(path: readonly V3[]): THREE.BufferGeometry {
  return cached('hunt-attic-crown', { path }, () => {
    const b = new CarvedBuilder();
    atticCrownInto(b, path);
    return b.build();
  });
}

/** The same into a builder of its own; `cubes` off along the flanks, too far from any eye to show them. */
export function atticCrownInto(b: CarvedBuilder, path: readonly V3[], cubes = true): void {
  // One in an uncarved block, whose stones reach round it, is left out.
  const inBlock = ({ x, y, z }: THREE.Vector3): boolean =>
    [-0.12, 0.12].every((dy) => BLOCK.courses.some((c) => y + dy > CORNICE_TOP_Y + c.y0 && y + dy <= CORNICE_TOP_Y + c.y1 && z < WALL_Z + c.front - 0.2 && PAIR_X.some((centre) => Math.abs(x - centre) < c.half - 0.12)));
  const H = ATTIC_CORNICE_TOP_Y - ATTIC_CORNICE_BOTTOM_Y;
  const foot = path[0]?.[1] ?? 0;
  b.joints = 'upright';
  const cornice = new ProfilePen(0, 0)
    .to(0.03, 0).to(0.03, 0.05).quarter(0.09, 0.09, true, 2).to(0.145, 0.142).to(0.145, 0.175).to(CUBE.d, 0.18).to(CUBE.d, 0.42).to(0.25, 0.43).quarter(0.07, 0.06, true, 2).to(0.4, 0.5).to(0.4, 0.65)
    .to(0.38, 0.655).to(0.38, 0.685).to(0.435, 0.69).to(0.435, 0.705).cyma(0.08, 0.135, 'recta', 2).to(0.53, 0.85).to(0.53, H - 0.02).to(0.5, H).to(0, H)
    .close();
  b.soot = (_x, y) => {
    const h = y - foot;
    return h > 0.845 ? 0.9 : h > 0.695 ? 0.35 : h > 0.495 ? 0.4 : h > 0.421 ? 0.12 : h > 0.178 ? 0.66 : 0.12;
  };
  sweepSooted(b, cornice, path, { omit: [-1], wall: 0, reach: 0.2 });
  // The course slopes to shed water onto the cornice; the coping overhangs a little.
  const [low, course, top] = [H - 0.01, CREST_FOOT_Y - ATTIC_CORNICE_BOTTOM_Y, CREST_PARAPET_Y - ATTIC_CORNICE_BOTTOM_Y];
  const crest = new ProfilePen(-0.3, low).to(0.47, low).to(CREST_D, low + 0.07).to(CREST_D, course - 0.03).to(CREST_D - 0.03, course).to(0.3, course).to(0.3, top - 0.18).to(0.3, top - 0.115).to(0.34, top - 0.105).to(0.34, top).to(-0.1, top).to(-0.1, course).to(-0.3, course).close();
  b.soot = (_x, y) => {
    const h = y - foot;
    return h > top - 0.11 ? 0 : h > top - 0.17 ? 0.97 : h > course + 0.01 ? 0.6 : h > course - 0.05 ? 0.4 : 0.08;
  };
  sweepInto(b, crest, path);
  b.joints = 'none';
  b.soot = 0.42;
  if (cubes) for (const { m, corner } of runOf(path, CUBE.pitch, CUBE.d + CUBE.reach, CUBE.w)) {
    const o = new THREE.Vector3(0, (CUBE.y0 + CUBE.y1) / 2, 0.2).applyMatrix4(m);
    if (inBlock(o)) continue;
    const mark = b.vertexCount;
    b.box([-CUBE.w / 2, CUBE.y0, CUBE.d - 0.004], [CUBE.w / 2, CUBE.y1, CUBE.d + CUBE.reach], corner ? [] : ['-z']);
    b.transform(mark, m);
  }
}
