/**
 * The half-moon crescents between the heads on the attic, and the cresting along the pavilion's flanks. The finish draws the beads round each
 * crescent's boss. Their number is an estimate from the spacing in the view from the avenue (exterior-images.md #84).
 * Evidence: Epicgenius 2023 (frame 31, at 2 mm to a pixel): 1.16 m across, its band plain and 0.24 m deep at the bottom, its horns turned round a boss each, with a ring
 * of beads round the boss; between them a plain dish 0.36 m across, and a leaf curling from under each boss toward the middle. Schneider 2019 (front-axis, zoomed): the
 * ground they stand on is darker than they are.
 * Frame of each part: origin at the foot of its middle on the parapet's face, +Z out of the building, +Y up.
 */
import * as THREE from 'three';

import { LEAF, shellPlace } from '../finish-carving.js';
import { cached } from '../lib/cache.js';
import { WEATHERED } from './antefix.js';
import { CarvedBuilder } from './carve.js';
import { faceInto } from './face.js';
import { discInto, WEDGE } from './foliage.js';
import { drawnAs, leafGridInto, stainedGridInto, stemInto, type Vec2 } from './relief.js';

const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const HANDS = [1, -1] as const;

/**
 * One side of the hood, from temple to crown, then the shoulder down to the foot. Each pair runs from the hair or collar to the outer edge.
 * The flanks are inferred from the front (./antefix.ts, exterior-images.md #1 and #84). Narrow ribs separate the five bowls.
 * The middle of each bowl stands out beyond its neighbours at the rim, but lies back under the hood.
 */
const HOOD = [
  [v3(0.275, 0.615, 0.32), v3(0.38, 0.65, 0.325)],
  [v3(0.31, 0.69, 0.35), v3(0.56, 0.746, 0.35)],
  [v3(0.29, 0.765, 0.37), v3(0.518, 0.914, 0.38)],
  [v3(0.27, 0.81, 0.398), v3(0.48, 1.023, 0.44)],
  [v3(0.22, 0.865, 0.42), v3(0.427, 1.155, 0.55)],
  [v3(0.155, 0.902, 0.437), v3(0.274, 1.19, 0.605)],
  [v3(0.094, 0.925, 0.46), v3(0.145, 1.22, 0.65)],
  [v3(0, 0.95, 0.49), v3(0, 1.27, 0.685)],
] as const;
const COLLAR = [
  [v3(0.205, 0.375, 0.29), v3(0.66, 0.24, 0.17)],
  [v3(0.16, 0.145, 0.21), v3(0.65, 0.05, 0.085)],
  [v3(0, 0.135, 0.245), v3(0, 0.025, 0.13)],
] as const;

/** Small enough to repeat along both returns, still seen in profile above the north column pair. */
function farHeadInto(b: CarvedBuilder): void {
  const around = (end: 0 | 1): THREE.Vector3[] => {
    const mirror = (p: THREE.Vector3): THREE.Vector3 => v3(-p.x, p.y, p.z);
    const arc = HOOD.map((pair) => pair[end]), foot = COLLAR.map((pair) => pair[end]);
    return [...arc, ...arc.slice(0, -1).reverse().map(mirror), ...foot.map(mirror), ...foot.slice(0, -1).reverse()];
  };
  const inner = around(0), rim = around(1);
  const arcEnd = 2 * (HOOD.length - 1);
  const middle = rim.map((p, k) => {
    const q = p.clone().lerp(inner[k] ?? p, 0.5);
    if (k < arcEnd && k % 3 === 1) q.z -= 0.09;
    return q;
  });
  const centre = inner.map(() => v3(0, 0.64, 0.31));
  const below = (row: THREE.Vector3[]): THREE.Vector3[] => [...row.slice(arcEnd), ...row.slice(0, 1)];
  const hair = [centre, inner].map((row) => row.slice(0, arcEnd + 1));
  leafGridInto(b, 'curls', hair, (i, j) => [j * 0.16, Math.abs(i - arcEnd / 2) * 0.08], { flip: true });
  b.soot = 0.28;
  b.grid([below(centre), below(inner)], { flip: true });
  // Across each bowl take two steps, then one across the ribs between bowls.
  for (let start = 0; start < arcEnd;) {
    const bowl = start % 3 === 0, span = bowl ? 2 : 1;
    const rows = [inner, middle, rim].map((row) => row.slice(start, start + span + 1));
    leafGridInto(b, 'shell', rows, (i, j) => shellPlace(bowl, (2 * i) / span - 1, j / 2), { flip: true });
    start += span;
  }
  // Here the middle row lies on the straight slope of the stone. Only the shell above needs that row.
  stainedGridInto(b, [below(inner), below(rim)], (i, j) => (j === 0 && i % 2 === 1 ? 0.48 : 0.15), { flip: true });
  // Bring the back of the shell down into the parapet, so the top of the hood also reads from the roof.
  b.soot = 0.6;
  b.grid([rim, rim.map((p) => v3(0.82 * p.x, Math.min(0.9, p.y), -0.1))], { wrapU: true, flip: true });
  // The stone finish picks out the lids and lips. Keep the brow, nose and chin in the profile.
  const mark = b.vertexCount;
  faceInto(b, { w: 0.18, h: 0.28, lean: 0.3 }, { rows: [-1, -0.85, -0.53, -0.275, -0.19, 0.36, 1], columns: [0, 0.2, 0.64, 1], drawn: true });
  b.transform(mark, new THREE.Matrix4().makeTranslation(0, 0.605, 0.25));
}

/** Half the outline of a crescent from the top of its horn, which is round about its boss, down to its middle: its inner edge and its outer one. */
const MOON: readonly (readonly [inner: Vec2, outer: Vec2])[] = [
  [[0.35, 0.69], [0.385, 0.735]], [[0.28, 0.64], [0.51, 0.7]], [[0.265, 0.55], [0.58, 0.59]], [[0.3, 0.43], [0.575, 0.41]], [[0.25, 0.32], [0.48, 0.23]], [[0.135, 0.255], [0.28, 0.085]], [[0, 0.235], [0, 0.025]],
];
/** Its face from the inner edge to the outer one: share of the way, how far it stands out, soot. */
const MOON_FACE: readonly (readonly [t: number, z: number, soot: number])[] = [[0, 0.05, 0.5], [0.08, 0.095, 0.22], [0.74, 0.1, 0.17], [0.92, 0.075, 0.4], [1, 0.045, 0.85]];
const BOSS = { x: 0.395, y: 0.57, r: 0.125 } as const;
/** How far over the course all that begins (Haklai 2012, square on, and frame 31). */
const MOON_FOOT = 0.045;

/** The boss in one horn. Its string of beads is too fine to cut in the stone at this height, so the finish draws it. */
function bossInto(b: CarvedBuilder, x: number, worn: number): void {
  const rows = [[0, 0.17 - worn], [0.07, 0.15 - worn], [0.082, 0.115], [0.108, 0.16 - worn], [BOSS.r, 0.07]] as const;
  const dome = rows.map(([r, z]) => Array.from({ length: 10 }, (_, k) => {
    const a = Math.PI * k / 5;
    return v3(x + r * Math.cos(a), BOSS.y + r * Math.sin(a), z);
  }));
  drawnAs(b, 'boss', (px, py) => [px - x, py - BOSS.y + LEAF.along / 2], () => {
    b.grid(dome, { wrapU: true, flip: true });
  });
  b.soot = 0.8;
  b.back(() => { b.polygon([...(dome.at(-1) ?? [])].reverse()); });
}

/** The half moon itself, its horns up, and the plain ground that fills it; `face` is a list like MOON_FACE. */
function moonInto(b: CarvedBuilder, face: typeof MOON_FACE, outline = MOON): void {
  // From the left horn round under to the right.
  const all = [...outline.map(([p, q]) => [[-p[0], p[1]], [-q[0], q[1]]] as const), ...outline.slice(0, -1).reverse()];
  const rows = face.map(([t, z]) => all.map(([p, q]) => v3(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z)));
  stainedGridInto(b, rows, (_i, j) => face[j]?.[2] ?? 0.1, { flip: true });
  const [inner, outer] = [rows[0] ?? [], rows.at(-1) ?? []];
  const flank = (e: 0 | -1): THREE.Vector3[] => rows.slice(0, -1).map((row) => row.at(e) ?? v3(0, 0, 0));
  // The ground inside it, where the dust lies, and the edge down to the parapet's face.
  b.soot = 0.66;
  b.polygon(inner);
  b.soot = 0.8;
  const rim = [...outer, ...flank(-1).reverse(), ...flank(0)];
  b.grid([rim, rim.map((p) => p.clone().setZ(-0.02))], { wrapU: true, flat: true, flip: true });
}

/** One crescent: the half moon, a boss with a notched ring in each horn, a leaf that curls from it, and a plain dish between them (Epicgenius 2023, frame 31). `which` tells the worn ones apart. */
export function crescent(which: number): THREE.BufferGeometry {
  return cached('hunt-crescent', { which }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [WEATHERED, 0.3];
    moonInto(b, MOON_FACE);
    for (const s of HANDS) {
      const worn = which === 1 && s === 1 ? 0.03 : 0;
      bossInto(b, s * BOSS.x, worn);
      // The leaf under it.
      const leaf = [v3(s * 0.38, 0.44, 0.07), v3(s * 0.27, 0.33, 0.08), v3(s * 0.14, 0.3, 0.06)];
      stemInto(b, leaf, (k) => [0.02, 0.045, 0.028][k] ?? 0.03, WEDGE, { soot: 0.15 });
    }
    discInto(b, 0, 0.5, 12, [[0, 0.11, 0.11, 0, 0], [0.142, 0.095, 0.095, 0.4, 0.4], [0.163, 0.13, 0.13, 0.05, 0.05], [0.185, 0.045, 0.045, 0.85, 0.85]]);
    b.transform(0, new THREE.Matrix4().makeTranslation(0, MOON_FOOT, 0));
    return b.build();
  });
}
/**
 * The cresting along the pavilion's flanks: `heads` heads `pitch` apart about the origin on the course's face, and a crescent between each two, `behind` them on the
 * parapet's. The finish carries the finer cuts at this distance.
 */
export function flankCrestingInto(b: CarvedBuilder, heads: number, pitch: number, behind: number): void {
  const place = (count: number, z: number, add: (part: CarvedBuilder) => void): void => {
    const part = new CarvedBuilder();
    part.joints = 'none';
    [part.grime, part.under] = [WEATHERED, 0.3];
    add(part);
    const relief = part.build();
    for (let k = 0; k < count; k++) b.include(relief, new THREE.Matrix4().makeTranslation((k - (count - 1) / 2) * pitch, 0, z));
  };
  place(heads, 0, farHeadInto);
  place(heads - 1, -behind, (part) => {
    // The shallow return uses one fewer bend in each horn so its two bosses can stand proud.
    moonInto(part, [[0, 0.1, 0.22], [1, 0.05, 0.45]], MOON.filter((_, i) => i !== 3));
    for (const sign of HANDS) {
      const x = sign * BOSS.x;
      const ring = Array.from({ length: 8 }, (_, k) => {
        const a = k * Math.PI / 4;
        return v3(x + BOSS.r * Math.cos(a), BOSS.y + BOSS.r * Math.sin(a), 0.092);
      });
      drawnAs(part, 'boss', (px, py) => [px - x, py - BOSS.y + LEAF.along / 2], () => {
        part.grid([ring.map(() => v3(x, BOSS.y, 0.166)), ring], { wrapU: true, flip: true });
      });
      part.back(() => { part.polygon(ring.reverse()); });
    }
  });
}
