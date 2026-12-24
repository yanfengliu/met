/**
 * The mouldings over the order: the main cornice with its dentils, carved modillions and rosettes, the attic's cornice with its eggs, and the four blocks of
 * stone that were never carved.
 * Evidence: Schneider 2019 (front-axis, zoomed), each height read at its own depth, and each projection from how far a break's end stands out in the picture:
 * an architrave of two fasciae whose cap stands 0.24 m out; dentils 0.196 m apart, 0.34 m out; modillions 0.45 m wide and 0.98 m apart with a square coffer
 * and a rosette between each two; a corona 0.17 m high, 1.22 m out, under a gutter moulding 0.5 m high, 1.43 m out; the attic's eggs 0.184 m apart.
 * PerpetualTraveler 2022 (entrance-up) for the soffits. The attic steps forward 0.45 m over each pair of columns: its cornice stands 0.8 % higher there in
 * the photograph.
 * Soot is dirt only: the gutter and its top, which stay wet, are near black in full sun; the corona below them is streaked; the soffit, its brackets and
 * rosettes, which rain never washes, are brown with it (entrance-up: far darker than the dentils beside them); the frieze is nearly clean.
 */
import * as THREE from 'three';

import { friezeProfile, MeshBuilder, ProfilePen, stackProfiles, type Profile, type V3 } from '../lib/index.js';
import { cached } from '../lib/cache.js';
import { seededRandom } from '../lib/organic.js';
import { seenAt } from '../lib/shown.js';
import { latheInto, sweepInto } from '../lib/sweep.js';
import { CarvedBuilder, studInto } from './carve.js';
import { ARCHITRAVE_TOP_Y, ATTIC_CORNICE_BOTTOM_Y, ATTIC_CORNICE_TOP_Y, BLOCK, COLUMN_TOP_Y, COLUMN_Z, CORNICE_H, CORNICE_P, CORNICE_TOP_Y, CORONA_P, CREST_D, CREST_FOOT_Y, CREST_PARAPET_Y, FRIEZE_TOP_Y, PAIR_X, WALL_Z } from './dims.js';
import { carvedGridInto, type Vec2 } from './relief.js';
import { rosetteInto } from './cresting.js';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);

/** The dentils, the modillions and the coffers, in metres up from the cornice's foot and out from the wall. */
const DENTIL = { pitch: 0.196, w: 0.13, y0: 0.12, y1: 0.37, d: 0.2, reach: 0.145 } as const;
export const MODILLION = { pitch: 0.98, w: 0.45, h: 0.43, d: 0.46, reach: 0.7, y: 0.92 } as const;
/** Where the middle of the soffit between two modillions lies, out from the frieze. */
export const COFFER_D = 0.825;

/** From the frieze: a small bed moulding, the dentils' block, an ovolo, the modillions' band, the soffit, the corona, a fillet and the gutter, whose top slopes back up to the wall. */
const mainProfile = (): Profile => {
  const [H, P, C] = [CORNICE_H, CORNICE_P, CORONA_P];
  return new ProfilePen(0, 0)
    .to(0.03, 0).to(0.04, 0.01).quarter(0.12, 0.08, true, 2).to(DENTIL.d, 0.1).to(DENTIL.d, 0.39).to(0.36, 0.395).to(0.36, 0.42).quarter(0.08, 0.06, true, 2)
    .to(MODILLION.d, 0.48).to(MODILLION.d, MODILLION.y).to(C - 0.03, MODILLION.y).to(C - 0.02, 0.935).to(C, 0.935).to(C, 1.1).to(C + 0.03, 1.105).to(C + 0.03, 1.15).to(C + 0.045, 1.16)
    .cyma(P - 0.03 - C - 0.045, 0.32, 'recta', 3).to(P, 1.49).to(P, 1.64).to(P - 0.04, 1.665).to(0.9, 1.71).to(0, H)
    .close();
};

/** The architrave of a break: two fasciae, each under a bead, and a cap on an ovolo. */
const architrave = (): Profile => {
  const H = ARCHITRAVE_TOP_Y - COLUMN_TOP_Y;
  return new ProfilePen(0, 0)
    .to(0.02, 0).to(0.02, 0.25).half(0, 0.035, 0.02, 2).to(0.075, 0.29).to(0.075, 0.66).half(0, 0.035, 0.02, 2).to(0.095, 0.7).quarter(0.1, 0.11, true, 2)
    .to(0.215, 0.82).to(0.24, 0.835).to(0.24, H - 0.02).to(0.2, H).to(0, H)
    .close();
};

/** Soot on the main cornice by height over its foot: black on the gutter and its top, grey streaks on the corona, brown where rain never comes. */
function mainSoot(y: number): number {
  if (y > 1.65) return 0.95;
  if (y > 1.485) return 0.78;
  if (y > 1.155) return 0.93;
  if (y > 1.102) return 0.5;
  if (y > 0.93) return 0.56;
  // The bed behind the dentils holds as much as the soffit; the dentils themselves are rinsed.
  return y > 0.9 || (y > 0.095 && y < 0.392) ? 0.66 : y > 0.47 ? 0.5 : y > 0.392 ? 0.25 : 0.3;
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
    b.joints = 'upright';
    b.soot = (_x, y) => (y < below ? (y > ARCHITRAVE_TOP_Y - COLUMN_TOP_Y - 0.01 && y < ARCHITRAVE_TOP_Y - COLUMN_TOP_Y + 0.01 ? 0.4 : 0.06) : mainSoot(y - below));
    // Its ends stand on a wall or on the next stretch, and its back on the wall or on the break's own block.
    sweepInto(b, profile, path, { caps: false, omit: [-1] });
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

/** A cream glass lamp on a stem under the main cornice (Schneider 2019, zoomed: four before each break's front, one at each side, their feet at Y 20.2). Origin at the soffit. */
export function corniceLamp(): THREE.BufferGeometry {
  return cached('hunt-cornice-lamp', {}, () => {
    const b = new MeshBuilder();
    latheInto(b, new ProfilePen(0, -0.7).to(0.08, -0.7).to(0.07, -0.32).to(0.018, -0.29).to(0.018, 0).to(0, 0).close(), { segments: 6, profileCreaseDeg: 50 });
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
 * A modillion: a scrolled bracket under the soffit. Its flanks show the scroll in section, its underside is a leaf of three lobes that curls over at the
 * front, between two plain rolls. Origin at its back's top, +Z out, hanging toward −Y.
 */
export function modillionLeaf(): THREE.BufferGeometry {
  return cached('hunt-modillion', {}, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [0.56, 0.25];
    const { w, h, reach } = MODILLION;
    // The underside from the wall out: the great scroll, the hollow, the leaf's curled tip, then the small scroll's face up to the soffit.
    const side: readonly Vec2[] = [[0, -h], [0.2 * reach, -h], [0.4 * reach, -0.84 * h], [0.6 * reach, -0.62 * h], [0.82 * reach, -0.62 * h], [reach, -0.44 * h], [reach, -0.2 * h], [0.9 * reach, -0.06 * h], [0.9 * reach, 0]];
    const columns = [-1, -0.62, -0.31, 0, 0.31, 0.62, 1];
    const lobes = [0, -0.035, 0.012, 0.03, 0.012, -0.035, 0];
    const rows = side.map(([z, y], j) => columns.map((u, i) => {
      const lobe = j > 0 && j < 7 ? (lobes[i] ?? 0) : 0;
      return new THREE.Vector3((u * w) / 2, y - (j < 5 ? lobe : lobe * 0.6), z + (j >= 4 ? lobe * 0.8 : 0));
    }));
    carvedGridInto(b, rows);
    b.soot = 0.08;
    for (const s of [1, -1]) {
      const edge = rows.map((row) => row[s === 1 ? row.length - 1 : 0] ?? new THREE.Vector3());
      const outline = [new THREE.Vector3((s * w) / 2, 0, 0), ...edge];
      b.planar(outline.map((p) => [s === 1 ? -p.z : p.z, p.y] as const), [], new THREE.Vector3((s * w) / 2, 0, 0), new THREE.Vector3(0, 0, -s), Y);
    }
    // Its back is on the cornice's bed.
    const top = rows.at(-1) ?? [];
    b.planar([...top.map((p) => [p.x, -p.z] as const), [w / 2, 0], [-w / 2, 0]], [], new THREE.Vector3(), X, new THREE.Vector3(0, 0, -1));
    // Its nearest eyes are on the second floor, eight metres below.
    return seenAt(b.build(), { eyes: -8.3, out: 9.3, wall: true });
  });
}

/** A rosette in the coffer between two modillions, facing down between the coffer's two rails: a ring of petals round an eye. Origin on the soffit. */
export function cofferRosette(): THREE.BufferGeometry {
  return cached('hunt-coffer-rosette', {}, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    b.grime = 0.5;
    rosetteInto(b, 0, 0, 0.01, 0.18, 0.09, 4);
    b.transform(0, new THREE.Matrix4().makeRotationX(Math.PI / 2));
    b.soot = 0.08;
    for (const z of [-0.33, 0.29]) b.box([-0.265, -0.04, z], [0.265, 0.01, z + 0.045]);
    return b.build();
  });
}

/**
 * Places of modillions along a straight cornice through `origin` (its foot at the wall) running along the unit direction `t`, at the distances `centres`,
 * and of rosettes midway between each two and at the distances `coffers`.
 */
export function bracketPlaces(origin: V3, t: V3, centres: readonly number[], coffers: readonly number[] = []): { modillions: THREE.Matrix4[]; rosettes: THREE.Matrix4[] } {
  const [o, along] = [new THREE.Vector3(...origin), new THREE.Vector3(...t)];
  const z = new THREE.Vector3().crossVectors(along, Y);
  const frame = (s: number, out: number): THREE.Matrix4 => new THREE.Matrix4().makeBasis(along, Y, z).setPosition(o.clone().addScaledVector(along, s).addScaledVector(z, out).addScaledVector(Y, MODILLION.y));
  const sorted = [...centres].sort((p, q) => p - q);
  return {
    modillions: sorted.map((s) => frame(s, MODILLION.d)),
    rosettes: [...sorted.slice(1).map((s, i) => (s + (sorted[i] ?? s)) / 2), ...coffers].map((s) => frame(s, COFFER_D)),
  };
}

/**
 * An egg of the attic's ovolo, half its width and height as `studInto` takes them. Nobody comes nearer than twenty metres, where it is four pixels by eight: four corners
 * do, set so that it is as tall as the six-sided one of 0.066 by 0.125 m would be and covers as much.
 */
const EGG = { half: 0.07, tall: 0.153 } as const;

/**
 * The attic's crown along `path`, which runs on the attic's wall face: a bed moulding, an ovolo of eggs 0.184 m apart, a corona and a gutter, 0.93 m in
 * all; then the course the cresting stands on and the low parapet behind it, with its black top.
 */
export function atticCrown(path: readonly V3[]): THREE.BufferGeometry {
  return cached('hunt-attic-crown', { path }, () => {
    const b = new CarvedBuilder();
    atticCrownInto(b, path);
    return b.build();
  });
}

/** The same into a builder of its own; `eggs` off along the flanks, too far from any eye to show them. */
export function atticCrownInto(b: CarvedBuilder, path: readonly V3[], eggs = true): void {
  // An egg in one of the uncarved blocks, whose stones reach round it, is left out.
  const inBlock = ({ x, y, z }: THREE.Vector3): boolean =>
    [-0.12, 0.12].every((dy) => BLOCK.courses.some((c) => y + dy > CORNICE_TOP_Y + c.y0 && y + dy <= CORNICE_TOP_Y + c.y1 && z < WALL_Z + c.front - 0.2 && PAIR_X.some((centre) => Math.abs(x - centre) < c.half - 0.12)));
  const H = ATTIC_CORNICE_TOP_Y - ATTIC_CORNICE_BOTTOM_Y;
  const foot = path[0]?.[1] ?? 0;
  b.joints = 'upright';
  const cornice = new ProfilePen(0, 0)
    .to(0.03, 0).to(0.03, 0.05).quarter(0.05, 0.09, true, 2).to(0.08, 0.16).to(0.1, 0.17).to(0.1, 0.21).quarter(0.14, 0.27, true, 3).to(0.24, 0.49).to(0.4, 0.5).to(0.4, 0.66)
    .to(0.42, 0.67).to(0.42, 0.7).to(0.435, 0.705).cyma(0.08, 0.135, 'recta', 2).to(0.53, 0.85).to(0.53, H - 0.02).to(0.5, H).to(0, H)
    .close();
  b.soot = (_x, y) => {
    const h = y - foot;
    // The ovolo is dark between its pale eggs.
    return h > 0.845 ? 0.9 : h > 0.695 ? 0.45 : h > 0.495 ? 0.22 : h > 0.2 ? 0.7 : 0.25;
  };
  sweepInto(b, cornice, path, { omit: [-1] });
  // The course slopes to shed water onto the cornice; the parapet's top overhangs a little.
  const [low, course, top] = [H - 0.01, CREST_FOOT_Y - ATTIC_CORNICE_BOTTOM_Y, CREST_PARAPET_Y - ATTIC_CORNICE_BOTTOM_Y];
  const crest = new ProfilePen(-0.3, low).to(0.47, low).to(CREST_D, low + 0.07).to(CREST_D, course - 0.03).to(CREST_D - 0.03, course).to(0.3, course).to(0.3, top - 0.06).to(0.33, top - 0.05).to(0.33, top).to(-0.1, top).to(-0.1, course).to(-0.3, course).close();
  b.soot = (_x, y) => {
    const h = y - foot;
    return h > top - 0.055 ? 0.95 : h > course + 0.01 ? 0.4 : h > course - 0.05 ? 0.6 : 0.26;
  };
  sweepInto(b, crest, path);
  b.joints = 'none';
  b.soot = 0.02;
  if (eggs) for (const { m } of runOf(path, 0.184, 0.2, 0.13)) {
    const o = new THREE.Vector3().setFromMatrixPosition(m);
    const [t, z] = [new THREE.Vector3().setFromMatrixColumn(m, 0), new THREE.Vector3().setFromMatrixColumn(m, 2)];
    // The eggs hang on the ovolo, so they lean out and down.
    const v = Y.clone().multiplyScalar(0.88).addScaledVector(z, 0.47);
    o.addScaledVector(z, 0.18).addScaledVector(Y, 0.345);
    if (!inBlock(o)) studInto(b, o, t, v, EGG.half, EGG.tall, 0.06, 4, { sink: 0.04, turn: Math.PI / 4 });
  }
}

/**
 * The uncarved blocks, one at each of `centres` (x) on the main cornice's top, no two alike: a foot, a two-coursed plinth that overhangs it, and courses
 * stepping back and up to the attic, each of several stones a little out of line, some picked rough. One geometry, so the four are one mesh.
 */
export function uncarvedBlocks(centres: readonly number[]): THREE.BufferGeometry {
  return cached('hunt-uncarved-blocks', { centres }, () => {
    const b = new CarvedBuilder();
    b.joints = 'split';
    centres.forEach((centre, which) => {
      const mark = b.vertexCount;
      const next = seededRandom(1902 + which);
      b.soot = 0.35;
      b.box([-BLOCK.foot.half, 0, BLOCK.back], [BLOCK.foot.half, BLOCK.courses[0].y0, BLOCK.foot.front], ['-z']);
      for (const { half, front, y0, y1, stones, rough } of BLOCK.courses) {
        let x0 = -half;
        for (let k = 0; k < stones; k++) {
          const x1 = k === stones - 1 ? half : -half + ((2 * half) / stones) * (k + 1 + 0.34 * (next() - 0.5));
          const end = k === 0 || k === stones - 1;
          const out = 0.09 * (next() - 0.5) + (end ? 0 : 0.02);
          const tone = 0.36 + 0.26 * next();
          stoneInto(b, x0 + 0.008, x1 - 0.008, y0, y1 - 0.02, front + out, tone, next() < rough, next);
          x0 = x1;
        }
      }
      b.transform(mark, new THREE.Matrix4().makeTranslation(centre, 0, 0));
    });
    return b.build();
  });
}

/**
 * One stone of a block: closed, its top blacker than its face. A rough one was split and left: its face swells and sinks up to 2.5 cm out of plane, and is
 * shaded round, since its few facets would show as creases; a dressed one is flat.
 */
function stoneInto(b: CarvedBuilder, x0: number, x1: number, y0: number, y1: number, front: number, tone: number, rough: boolean, next: () => number): void {
  // The backs lie in the attic, but for the top course's, which is over the attic's cornice.
  const clear = y1 > ATTIC_CORNICE_TOP_Y - CORNICE_TOP_Y;
  if (!rough) {
    b.soot = (_x, y) => Math.min(1, tone + (y > y1 - 1e-6 ? 0.25 : 0));
    b.box([x0, y0, BLOCK.back], [x1, y1, front], clear ? [] : ['-z']);
    return;
  }
  const [nx, ny] = [3, 2];
  const face = Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_v, i) => {
    const edge = i === 0 || i === nx || j === 0 || j === ny;
    const slide = (span: number): number => (next() - 0.5) * 0.7 * span;
    const x = x0 + ((x1 - x0) * i) / nx + (i > 0 && i < nx ? slide((x1 - x0) / nx) : 0);
    const y = y0 + ((y1 - y0) * j) / ny + (j > 0 && j < ny ? slide((y1 - y0) / ny) : 0);
    return new THREE.Vector3(x, y, front + (edge ? -0.02 * next() : 0.025 * next()));
  }));
  b.soot = tone;
  b.grid(face, { flattest: true });
  const [bottom, top] = [face[0] ?? [], face.at(-1) ?? []];
  const [left, right] = [face.map((row) => row[0] ?? new THREE.Vector3()), face.map((row) => row.at(-1) ?? new THREE.Vector3())];
  const strip = (edge: readonly THREE.Vector3[], soot: number): void => {
    b.soot = soot;
    b.grid([edge, edge.map((p) => p.clone().setZ(BLOCK.back))], { flat: true });
  };
  strip(top, Math.min(1, tone + 0.3));
  strip([...bottom].reverse(), tone);
  strip([...right].reverse(), tone);
  strip(left, tone);
  if (!clear) return;
  const loop = [...bottom, ...right.slice(1), ...[...top].reverse().slice(1), ...[...left].reverse().slice(1, -1)];
  b.planar(loop.map((p) => [-p.x, p.y] as const).reverse(), [], new THREE.Vector3(0, 0, BLOCK.back), new THREE.Vector3(-1, 0, 0), Y);
}
