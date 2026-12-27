/**
 * The half-moon crescents between the heads on the attic, and the cresting along the pavilion's flanks. Only the band of small balls around each boss
 * is drawn in the finish. Their number is an estimate from the spacing in the view from the avenue (exterior-images.md #84).
 * Evidence: Epicgenius 2023 (frame 31, at 2 mm to a pixel): 1.16 m across, its band plain and 0.24 m deep at the bottom, its horns turned round a boss each, with a ring
 * of beads round the boss; between them a plain dish 0.36 m across, and a leaf curling from under each boss toward the middle. Schneider 2019 (front-axis, zoomed): the
 * ground they stand on is darker than they are.
 * Frame of each part: origin at the foot of its middle on the parapet's face, +Z out of the building, +Y up.
 */
import * as THREE from 'three';

import { LEAF } from '../finish-carving.js';
import { cached } from '../lib/cache.js';
import { WEATHERED } from './antefix.js';
import { CarvedBuilder } from './carve.js';
import { discInto, WEDGE } from './foliage.js';
import { drawnAs, lensInto, stainedGridInto, stemInto, type Vec2 } from './relief.js';

const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const HANDS = [1, -1] as const;

/** The heads' sizes (./antefix.ts), as far as they show from afar: the face's middle, and the shell's, its half-sizes and how far it reaches below the level. */
const HEAD = { y: 0.605 } as const;
const SHELL = { y: 0.84, rx: 0.55, ry: 0.43, below: 27 } as const;

/** The same head for a skyline nobody sees from nearer than the wings' roofs: a hood of eight broad flutes, the face and the breast. */
function farHeadInto(b: CarvedBuilder): void {
  const [flutes, foot] = [8, [[-0.66, 0.05], [0, 0.02], [0.66, 0.05]] as readonly Vec2[]];
  lensInto(b, flutes + 1 + foot.length, [0.55, 1], (k, t) => {
    if (t === 0) return v3(0, HEAD.y, 0.1);
    const low = foot[k - flutes - 1];
    if (low !== undefined) return v3(low[0] * t, HEAD.y + (low[1] - HEAD.y) * t, t < 1 ? 0.14 : 0.05);
    const a = ((-SHELL.below + ((180 + 2 * SHELL.below) * k) / flutes) * Math.PI) / 180;
    const reach = (t < 1 ? 0.6 : 1) * (k % 2 === 1 && t === 1 ? 0.95 : 1);
    const hood = 0.13 + 0.36 * Math.max(0, Math.sin(a));
    return v3(SHELL.rx * reach * Math.cos(a), SHELL.y + SHELL.ry * reach * Math.sin(a), 0.18 + hood * (t < 1 ? 0.42 : 1) + (k % 2 === 1 ? -0.04 : 0.02));
  }, -0.1, { soot: 0.2, gain: 1.3 });
  const round = (cx: number, cy: number, rx: number, ry: number, z0: number, h: number, spokes: number): void => {
    lensInto(b, spokes, [0.7, 1], (k, t) => {
      const a = (2 * Math.PI * (k + 0.5)) / spokes;
      return v3(cx + rx * t * Math.cos(a), cy + ry * t * Math.sin(a), z0 + h * (t === 0 ? 1 : t < 1 ? 0.75 : 0));
    }, z0 - 0.02);
  };
  round(0, HEAD.y, 0.24, 0.29, 0.25, 0.24, 7);
  round(0, 0.3, 0.33, 0.2, 0.1, 0.13, 6);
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
function moonInto(b: CarvedBuilder, face: typeof MOON_FACE): void {
  // From the left horn round under to the right.
  const all = [...MOON.map(([p, q]) => [[-p[0], p[1]], [-q[0], q[1]]] as const), ...MOON.slice(0, -1).reverse()];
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
 * parapet's. Nobody comes nearer to it than the wings' roofs, so each is a few dozen faces.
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
  place(heads - 1, -behind, (part) => { moonInto(part, [[0, 0.03, 0.4], [0.2, 0.1, 0.1], [1, 0.05, 0.6]]); });
}
