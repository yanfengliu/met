/**
 * The great capitals' foliage: the two rows of acanthus leaves that climb the bell, the collars out of which the scrolls spring, and the narrow leaves that sheathe
 * the scrolls' stems. The finish draws what is cut in them (../finish-carving.ts); here are the swelling bodies and the tips that roll out and hang over.
 * Evidence: Epicgenius 2023 (frame 31, square on, 236 px a metre), heights over the leaves' feet: eight leaves crest at 0.45 m and eight between them at 0.65; each
 * tip is a pale awning of five to seven lobes, 0.12 m deep and arched, dark under it; over each lower leaf a round collar 0.21 m wide on a fluted cup, and
 * out of it two ribbed leaves, one bent outward under the corner's scroll and one inward under the small one.
 * Frame: the bell's axis upright at the origin, y = 0 at the leaves' feet; a leaf faces an angle from +Z toward +X.
 */
import * as THREE from 'three';

import type { CarvedBuilder } from './carve.js';
import { leafGridInto, stainedGridInto } from './relief.js';

const X = new THREE.Vector3(1, 0, 0);
const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** The bell under the leaves: its radius at each height, up to the lip that shows under the abacus. */
export const BELL: readonly (readonly [y: number, r: number])[] = [[0, 0.645], [0.8, 0.68], [0.87, 0.695], [1.0, 0.735], [1.035, 0.77], [1.07, 0.775], [1.1, 0.74]];

/** Where a leaf or a collar stands: which way it faces, and for a pilaster, whose bell is flat, how far along it. */
export interface Stand {
  readonly turn: number;
  readonly along?: number;
}
/** A point `a` metres round the bell from the middle of a stand, `r` out from the bell's axis and `y` up. */
function round({ turn, along }: Stand, a: number, r: number, y: number): THREE.Vector3 {
  if (along === undefined) return v3(r * Math.sin(turn + a / 0.7), y, r * Math.cos(turn + a / 0.7));
  return across({ turn, along }, a, r, y);
}
/** A point `a` metres to one side of a stand's middle, on the upright plane `r` out from the bell's axis. */
const across = ({ turn, along = 0 }: Stand, a: number, r: number, y: number): THREE.Vector3 => v3(along + a * Math.cos(turn) + r * Math.sin(turn), y, r * Math.cos(turn) - a * Math.sin(turn));
/** Where the edges of what is carved on the bell run into it: on an upright plane, so that its back, which no one sees, needs no faces (src/model/lib/builder.ts `back`). */
const LET_IN = 0.585;

/** One height of a leaf: how far out from the bell's axis its middle stands there, how high, and half the leaf's width. */
type Station = readonly [r: number, y: number, half: number];
interface Leaf {
  readonly kind: 'lower' | 'upper';
  /** Up its face, from the foot to where it leaves the bell. */
  readonly face: readonly Station[];
  /** Its tip: under the curl, the lip that hangs lowest, and over the round of the awning to its crest. */
  readonly tip: readonly Station[];
  /** Where the tip's ends draw together at each side: how far out, how high and how far from the leaf's middle. */
  readonly ends: readonly [r: number, y: number, half: number];
}
export const LOWER: Leaf = {
  kind: 'lower',
  face: [[0.662, 0, 0.16], [0.674, 0.16, 0.2], [0.697, 0.29, 0.205], [0.735, 0.372, 0.19]],
  tip: [[0.795, 0.405, 0.175], [0.855, 0.34, 0.155], [0.872, 0.405, 0.168], [0.79, 0.457, 0.165]],
  ends: [0.72, 0.386, 0.17],
};
export const UPPER: Leaf = {
  kind: 'upper',
  face: [[0.655, 0, 0.14], [0.667, 0.25, 0.17], [0.692, 0.43, 0.2], [0.735, 0.555, 0.19]],
  tip: [[0.8, 0.612, 0.17], [0.893, 0.54, 0.15], [0.911, 0.605, 0.162], [0.838, 0.657, 0.16]],
  ends: [0.735, 0.565, 0.165],
};

/** Lines up a leaf, by their share of its half width: how far each swells out of the bell, how far the lip's lobe there hangs, and how far the tip is drawn in toward its ends. */
type Line = readonly [u: number, swell: number, lobe: number, drawn: number];
const half = (lines: readonly Line[]): readonly Line[] => [...lines.map(([u, ...rest]) => [-u, ...rest] as const), ...[...lines].reverse().slice(1)];
const FINE = half([[1, 0, 0, 1], [0.7, 0.012, -0.012, 0.32], [0.36, -0.002, 0.012, 0.06], [0, 0.008, -0.026, 0]]);
const PLAIN = half([[1, 0, 0, 1], [0.55, 0.008, -0.008, 0.2], [0, 0.006, -0.02, 0]]);

/** A leaf on the bell, its edges let into it. `worn` is how much of its lip is broken off, 0 to 1, and `lean` how far its tip hangs to one side, in metres. */
export function leafInto(b: CarvedBuilder, { kind, face, tip, ends: [endR, endY, endA] }: Leaf, stand: Stand, options: { worn?: number; lean?: number; plain?: boolean } = {}): void {
  const { worn = 0, lean = 0, plain = false } = options;
  const lines = plain ? PLAIN : FINE;
  const wide = (u: number, half: number): number => (Math.abs(u) === 1 ? 1.12 * u * half : u * half);
  const body = face.map(([r, y, half]) => lines.map(([u, swell]) => (Math.abs(u) === 1 ? across(stand, wide(u, half), LET_IN, y) : round(stand, wide(u, half), r + swell, y))));
  const awning = tip.map(([r, y, half], j) => lines.map(([u, , lobe, drawn]) => {
    const low = j === 1 ? lobe + 0.05 * worn : j === 2 ? 0.02 * worn : 0;
    // Its lobes stand out from under the awning too, where they are seen against the dark.
    const free = round(stand, u * half + lean, r - 0.05 * u * u - (j === 2 ? 0.9 * lobe : 0) - (j === 1 || j === 2 ? 0.02 * worn : 0), y - 0.035 * u * u + low);
    const end = round(stand, Math.sign(u) * endA, endR, endY);
    return drawn === 1 ? end : free.lerp(end, drawn);
  }));
  // From the foot up the face, under the curl and down to the lip.
  const under = [...body, ...awning.slice(0, 2)];
  const stations = [...face, ...tip.slice(0, 2)];
  const climbed = stations.map((_, j) => stations.slice(1, j + 1).reduce((sum, [r, y], k) => sum + Math.hypot(r - (stations[k]?.[0] ?? 0), y - (stations[k]?.[1] ?? 0)), 0));
  leafGridInto(b, kind, under, (i, j) => [wide(lines[i]?.[0] ?? 0, stations[j]?.[2] ?? 0), climbed[j] ?? 0]);
  // Over the awning, from its lip to its crest.
  const over = awning.slice(1);
  const risen = [0, 0.066, 0.165];
  leafGridInto(b, 'tip', over, (i, j) => [(lines[i]?.[0] ?? 0) * (tip[j + 1]?.[2] ?? 0), risen[j] ?? 0]);
  // Its top behind the crest, which only the pigeons see, down to where its sides end in the bell; and its foot.
  const [crest, highest] = [over.at(-1) ?? [], body.at(-1) ?? []];
  b.soot = 0.9;
  b.polygon([...crest, highest.at(-1) ?? X, highest[0] ?? X]);
  b.polygon([...(body[0] ?? [])].reverse());
}

/** Half round the bell's front from side to side: the collar's facets, in degrees from straight out. */
const FACETS = [-90, -45, 0, 45, 90].map((deg) => (deg * Math.PI) / 180);
/** The collar on its cup: heights, half widths there, and the soot. */
const COLLAR: readonly (readonly [y: number, half: number, soot: number])[] = [[0.46, 0.066, 1], [0.545, 0.084, 0.3], [0.555, 0.096, 0.95], [0.583, 0.118, 0.12], [0.63, 0.116, 0.03], [0.67, 0.08, 0.5]];
/** The middle of its round lies in the bell. */
const COLLAR_R = 0.64;

/** The round collar over a lower leaf, on its fluted cup. */
export function collarInto(b: CarvedBuilder, stand: Stand): void {
  const rows = COLLAR.map(([y, half]) => FACETS.map((a) => across(stand, half * Math.sin(a), COLLAR_R + 0.9 * half * Math.cos(a), y)));
  // The cup's flutes show as two dark ones between three pale.
  stainedGridInto(b, rows, (i, j) => (j === 1 && i % 2 === 1 ? 0.75 : (COLLAR[j]?.[2] ?? 0)));
  b.soot = 0.8;
  b.polygon([...(rows[0] ?? [])].reverse());
  b.polygon([...(rows.at(-1) ?? [])]);
}

/** A narrow leaf's section: two sides, the ridge of its face, and its back. */
const STRAP: readonly (readonly [u: number, high: number])[] = [[1, 0], [0, 0.45], [-1, 0], [0, -0.35]];

/** A ribbed leaf along a path, closed at both ends, its face to `out`; half its width at each place. */
export function sheathInto(b: CarvedBuilder, path: readonly THREE.Vector3[], widths: readonly number[], out: THREE.Vector3): void {
  // How far each place lies from its tip.
  const lengths = path.map((_, k) => path.slice(k + 1).reduce((sum, p, i) => sum + p.distanceTo(path[k + i] ?? p), 0));
  const rows = path.map((p, k) => {
    const way = (path[k + 1] ?? p).clone().sub(path[k - 1] ?? p).normalize();
    const side = new THREE.Vector3().crossVectors(way, out).normalize();
    const face = new THREE.Vector3().crossVectors(side, way).normalize();
    return STRAP.map(([u, high]) => p.clone().addScaledVector(side, (widths[k] ?? 0) * u).addScaledVector(face, (widths[k] ?? 0) * high));
  });
  leafGridInto(b, 'sheath', rows, (i, j) => [(STRAP[i]?.[0] ?? 0) * (widths[j] ?? 0), lengths[j] ?? 0], { wrapU: true, flip: true });
  b.soot = 0.7;
  b.polygon([...(rows[0] ?? [])]);
  b.polygon([...(rows.at(-1) ?? [])].reverse());
}
