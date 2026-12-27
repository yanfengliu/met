/**
 * The calm, full faces that Karl Bitter gave the front: Athena's on the keystones, the women's under the shells of the cresting, and the old masters' that look out
 * of their medallions.
 * The face above the attic has a broad jaw and a parting just below the bow. The eyes lie about three fifths of the way up from the chin
 * to the parting (exterior-images.md #84).
 * Evidence: Epicgenius 2023 (frame 31, at 1.4 mm to a pixel) for the face of a keystone: broad and even, a straight nose that runs on from the brow, eyes half
 * closed under heavy lids, short full lips a little apart, a round chin. It leans forward, as a head does that is to be seen from far below.
 * The relief is a formula, so its shading is smoother than its few triangles; its rows and columns stand where a face has its edges.
 */
import * as THREE from 'three';

import { FACE, LEAF, leafMark } from '../finish-carving.js';
import type { CarvedBuilder } from './carve.js';
import { table, type Vec2 } from './relief.js';

/** Heights are shares of half the face, −1 under the chin and 1 at the hairline; everything else is in halves of its width. */
interface FaceForm {
  /** Half its width and half its height, metres. */
  readonly w: number;
  readonly h: number;
  /** How far its brow leans out over its chin. */
  readonly lean?: number;
  /** How far its relief stands out: 1 is a head in the round. */
  readonly relief?: number;
  /** Half its outline's width by height, where it is not the common one. */
  readonly outline?: readonly Vec2[];
}

/** Half the outline's width by height. */
export const OUTLINE: readonly Vec2[] = [[-1, 0.3], [-0.95, 0.46], [-0.86, 0.62], [-0.72, 0.76], [-0.5, 0.88], [-0.25, 0.96], [0, 1], [0.35, 1], [0.65, 0.96], [0.85, 0.9], [1, 0.8]];
/** How far the middle stands out, without the nose: the chin, the lips' mound, the brow and the forehead. */
export const MIDDLE: readonly Vec2[] = [[-1, 0.5], [-0.95, 0.8], [-0.86, 0.98], [-0.74, 0.98], [-0.6, 1.02], [-0.42, 1.04], [-0.27, 1], [0, 0.98], [0.2, 1], [0.36, 1.07], [0.65, 1.0], [1, 0.8]];
/** The nose: how far it stands out of that, and half its width. */
const NOSE: readonly (readonly [v: number, out: number, half: number])[] = [[-1, 0, 0.27], [-0.275, 0, 0.27], [-0.25, 0.22, 0.26], [-0.2, 0.42, 0.24], [-0.1, 0.35, 0.21], [0.05, 0.24, 0.17], [0.2, 0.14, 0.15], [0.32, 0.05, 0.17], [0.42, 0, 0.2]];
const NOSE_OUT: readonly Vec2[] = NOSE.map(([v, out]) => [v, out]);
const NOSE_HALF: readonly Vec2[] = NOSE.map(([v, , half]) => [v, half]);
/** The eyes: how far from the middle, and how high. */
const EYE = { x: 0.5, y: 0.155 } as const;
/** The mouth's line, and half its width. */
const MOUTH = { y: -0.53, half: 0.33 } as const;

const bell = (x: number, width: number): number => Math.exp(-((x / width) ** 2));
const smooth = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** What a face lies on: half its outline's width and how far its middle stands out, by height; how far its brow leans out over its chin; and how far behind the plane of its cheeks its sides run back. */
export interface Skull {
  readonly outline: readonly Vec2[];
  readonly middle: readonly Vec2[];
  readonly lean: number;
  readonly deep: number;
}

/** How far the face stands out at `x` halves of its width from the middle and at the height `v`. */
export function standsOut(x: number, v: number, { outline, middle, lean, deep }: Skull): number {
  const a = Math.abs(x);
  const q = Math.min(1, a / table(outline, v));
  const round = (1 - q ** 2.4) ** 0.62;
  let z = round * (table(middle, v) + lean * (1 + v) + deep) - deep;
  // The nose, a wedge with a flat ridge; its wings curve out at the foot.
  const half = table(NOSE_HALF, v);
  z += table(NOSE_OUT, v) * (1 - smooth((a - 0.24 * half) / (0.86 * half)));
  // The socket, and in it the ball: a heavy lid over its upper half, the lower one running out into the cheek.
  const [ex, ey] = [a - EYE.x, v - EYE.y];
  z -= 0.24 * bell(ex + 0.02, 0.3) * bell(ey - 0.06, 0.11);
  const ball = Math.max(0, 1 - (ex / 0.27) ** 2 - ((ey - 0.02) / (ey > 0.02 ? 0.12 : 0.17)) ** 2);
  z += 0.19 * ball ** (ey > 0.02 ? 0.7 : 1.1);
  z += 0.05 * ball ** 0.5 * smooth((ey - 0.02 + 0.5 * ex ** 2) / 0.02);
  // The brow runs level and a little up to its outer end.
  z += 0.06 * bell(v - 0.345 - 0.03 * a + 0.12 * (a - 0.5) ** 2, 0.045) * smooth((0.98 - a) / 0.3) * smooth(a / 0.14);
  // Cheekbones, lips and chin.
  z += 0.05 * bell(a - 0.6, 0.22) * bell(v + 0.06, 0.16);
  const lip = smooth((MOUTH.half + 0.05 - a) / 0.26);
  z += lip * (0.085 * bell(v - MOUTH.y - 0.055 + 0.03 * a, 0.045) + 0.1 * bell(v - MOUTH.y + 0.062, 0.05) - 0.1 * bell(v - MOUTH.y, 0.018));
  z -= 0.05 * bell(v + 0.7, 0.05) * bell(a, 0.3);
  z += 0.07 * bell(v + 0.83, 0.09) * bell(a, 0.3);
  // Its edge lies in the head.
  return q >= 1 ? 0 - deep : z;
}

/** Where a face has its edges: heights from the chin up, and shares of the outline from its middle out. */
export interface FaceGrid {
  readonly rows: readonly number[];
  readonly columns: readonly number[];
  readonly drawn?: boolean;
}
/** For a face that is looked at from ten metres. */
export const NEAR_FACE: FaceGrid = {
  rows: [-1, -0.94, -0.83, -0.7, -0.595, -0.53, -0.475, -0.37, -0.275, -0.24, -0.18, -0.02, 0.13, 0.175, 0.2, 0.28, 0.35, 0.5, 0.75, 1],
  columns: [0, 0.07, 0.17, 0.3, 0.5, 0.7, 0.88, 1],
};
/** For one twice as far off or half as large. */
export const FAR_FACE: FaceGrid = {
  rows: [-1, -0.92, -0.76, -0.6, -0.53, -0.46, -0.275, -0.2, 0.06, 0.15, 0.225, 0.35, 0.65, 1],
  columns: [0, 0.1, 0.27, 0.5, 0.78, 1],
};

/** For one against the sky, never nearer than twenty-five metres. */
export const SMALL_FACE: FaceGrid = {
  rows: [-1, -0.87, -0.64, -0.53, -0.44, -0.275, -0.19, 0.08, 0.2, 0.36, 0.7, 1],
  columns: [0, 0.17, 0.45, 0.74, 1],
  drawn: true,
};

/** A face about (0, 0), its edge at z = 0 and its flat back there too, which is left out where it stands against a head. The finish draws the features of a `drawn` one (../finish-carving.ts), which its few vertices are too far apart to darken. */
export function faceInto(b: CarvedBuilder, { w, h, lean = 0.25, relief = 1, outline = OUTLINE }: FaceForm, { rows, columns, drawn = false }: FaceGrid): void {
  const across = [...columns.slice(1).reverse().map((u) => -u), ...columns];
  const n = across.length;
  const skull = { outline, middle: MIDDLE, lean, deep: 0 };
  const at = (x: number, v: number, out = new THREE.Vector3()): THREE.Vector3 => out.set(x * w, v * h, relief * w * standsOut(x, v, skull));
  const [e, f, p, q] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const vertex = (u: number, v: number, soot: number): number => {
    const width = table(outline, v), x = u * width;
    // The slope a little way either side, or from the edge inward.
    const [x0, x1] = [Math.max(-width, x - 0.02), Math.min(width, x + 0.02)];
    const [v0, v1] = [Math.max(-1, v - 0.012), Math.min(1, v + 0.012)];
    e.subVectors(at(x1, v, e), at(x0, v, p));
    f.subVectors(at(x, v1, f), at(x, v0, p));
    b.soot = drawn ? (FACE.y + v * FACE.h) / LEAF.along : soot;
    b.leaf = drawn ? leafMark('face', x * FACE.w) : undefined;
    const made = b.vertexAt(at(x, v, p), q.crossVectors(e, f));
    b.leaf = undefined;
    return made;
  };
  const dirt = (u: number, v: number): number => {
    const x = Math.abs(u * table(outline, v));
    if (Math.abs(u) > 0.99) return 0.7;
    const lips = Math.abs(v - MOUTH.y) < 0.01 && x < MOUTH.half ? 0.85 : 0;
    // Beside the nose the socket is deepest; the ball stands pale between the dark of the upper lid and the lower one.
    const lid = columns.length < 6 ? 0 : Math.abs(x - EYE.x) < 0.24 && Math.abs(v - 0.28) < 0.005 ? 0.62 : Math.abs(x - EYE.x) < 0.2 && Math.abs(v - 0.175) < 0.005 ? 0.55 : v > 0.1 && v < 0.4 && x > 0.15 && x < 0.32 ? 0.6 : Math.abs(v - 0.35) < 0.005 && x < 0.75 ? 0.25 : 0;
    // Where the grid is too coarse for a lid the whole eye lies in the dark of its socket, which begins under the brow.
    const eye = columns.length < 6 && x > 0.1 ? (Math.abs(v - 0.2) < 0.01 ? (x < 0.3 ? 0.5 : x < 0.6 ? 1 : 0.7) : v > 0.3 && v < 0.4 ? 0.45 : v > 0.05 && v < 0.1 ? 0.3 : 0) : 0;
    const nose = v < -0.265 && v > -0.3 && x < 0.24 ? 0.55 : 0;
    return Math.max(0.03, lips, lid, eye, nose, v < -0.93 ? 0.45 : 0);
  };
  const ids = rows.map((v) => across.map((u) => vertex(u, v, dirt(u, v))));
  const half = columns.length - 1;
  rows.slice(1).forEach((v, j) => {
    for (let i = 0; i + 1 < n; i++) {
      let [p, q, r, s] = [ids[j]?.[i] ?? 0, ids[j]?.[i + 1] ?? 0, ids[j + 1]?.[i + 1] ?? 0, ids[j + 1]?.[i] ?? 0];
      // The nostrils, black up to their edges, where the grid is fine enough to hold them.
      if (half > 6 && Math.abs(v + 0.24) < 0.01 && (i === half + 1 || i === half - 2)) {
        const [below = v] = [rows[j]];
        [p, q, r, s] = [vertex(across[i] ?? 0, below, 1), vertex(across[i + 1] ?? 0, below, 1), vertex(across[i + 1] ?? 0, v, 1), vertex(across[i] ?? 0, v, 1)];
      }
      // Mirrored on the other side of the nose, so both halves fold alike.
      if (i < half) {
        b.triangle(p, q, s);
        b.triangle(q, r, s);
      } else b.quad(p, q, r, s);
    }
  });
  b.soot = 0.6;
  b.polygon([...(rows[0] === undefined ? [] : across.map((u) => at(u * table(outline, -1), -1)))].reverse());
  b.polygon(across.map((u) => at(u * table(outline, 1), 1)));
}
