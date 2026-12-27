/**
 * The land as one map, drawn once from the numbers of ./land.ts and the site's own path lines: 1,024 texels a side, 2 m each. The lawns, the outer ground and
 * the canopy all read it, so a path that leaves the site goes on where it left. Channels:
 *   red: how far inside (over 0.5) or outside a paved way a point lies; green: the same for water; both 16 m from 0 to 1, so an edge read between texels
 *   stays crisp; blue: how thick the trees stand, 0 to 1, but on the park's roads how far to one side of its middle a point lies, 0.5 on it, for the lines
 *   painted there; alpha: 0.5 for neither, down to 0 for bare earth, up to 1 for one of the park's roads and
 *   back to 0.5 within 2 m of its edge.
 */
import { EAST_LINE_Z, PARK_EDGE_Z } from '../model/site/ground.js';
import { EAST_DRIVE, EAST_DRIVE_WIDTH, FOOTPATHS, FOOTPATH_WIDTH, NEEDLE, TRANSVERSE, TRANSVERSE_KERB, TRANSVERSE_WIDTH } from '../model/site/path-lines.js';
import { PARK_PLANTS } from '../model/site/park-trees.js';
import { seeded } from '../model/site/random.js';
import { SITE_MAX_X, SITE_MIN_X, SITE_MIN_Z } from '../model/frame.js';
import { AVENUES, DRIVES, INFIELDS, LAWNS, LOOP_HALF, MAP, PARK, PARK_WEST, PATHS, RIVER, SECTION, STREETS, WATERS, crossings, rounded } from './land.js';
import type { Point } from './land.js';
import { PARK_ACROSS } from './park-kinds.js';

export const TEXELS = 1024;
const STEP = MAP.side / TEXELS;
/** Metres either side of an edge that red and green tell apart. */
export const REACH = 8;
/** What alpha holds over its middle for the park's two kinds of road. */
const LOOP = 1;
const THROUGH = 0.7;

const texelX = (x: number): number => (x - MAP.x0) / STEP - 0.5;
const texelZ = (z: number): number => (z - MAP.z0) / STEP - 0.5;
const clampTexel = (v: number): number => Math.max(0, Math.min(TEXELS - 1, v));

/** Where a line of texels lies between the knots of a noise: per texel the knot before it, and how far on toward the next it is, smoothed. */
function knots(cell: number): { readonly knot: Int32Array; readonly on: Float64Array } {
  const [knot, on] = [new Int32Array(TEXELS), new Float64Array(TEXELS)];
  for (let i = 0; i < TEXELS; i += 1) {
    const u = ((i + 0.5) * STEP) / cell;
    const s = u - Math.floor(u);
    knot[i] = Math.floor(u);
    on[i] = s * s * (3 - 2 * s);
  }
  return { knot, on };
}

/** Smooth noise of period `cell` metres, from 0 to 1, by texel. */
function swells(seed: number, cell: number): (j: number) => Float64Array {
  const side = 64;
  const random = seeded(seed);
  const value = Float32Array.from({ length: side * side }, random);
  const { knot, on } = knots(cell);
  // The rows between two knots share their horizontal blends. Keep the two current rows and round only in the finished map.
  const low = new Float64Array(TEXELS), high = new Float64Array(TEXELS), out = new Float64Array(TEXELS);
  let previous = -1;
  return (j) => {
    const q = knot[j] ?? 0, b = on[j] ?? 0;
    if (q !== previous) {
      const bottom = (q & 63) * side, top = ((q + 1) & 63) * side;
      for (let i = 0; i < TEXELS; i += 1) {
        const p = knot[i] ?? 0, a = on[i] ?? 0;
        const left = p & 63, right = (p + 1) & 63;
        low[i] = (value[bottom + left] ?? 0) * (1 - a) + (value[bottom + right] ?? 0) * a;
        high[i] = (value[top + left] ?? 0) * (1 - a) + (value[top + right] ?? 0) * a;
      }
      previous = q;
    }
    for (let i = 0; i < TEXELS; i += 1) out[i] = (low[i] ?? 0) * (1 - b) + (high[i] ?? 0) * b;
    return out;
  };
}

/** Calls `write` for every texel within `reach` metres of the segment a → b with its distance, and with the side of the segment it lies on, 1 or -1. */
function near(a: Point, b: Point, reach: number, write: (at: number, d: number, side: number) => void): void {
  const i0 = Math.ceil(clampTexel(texelX(Math.min(a[0], b[0]) - reach)));
  const i1 = Math.floor(clampTexel(texelX(Math.max(a[0], b[0]) + reach)));
  const j0 = Math.ceil(clampTexel(texelZ(Math.min(a[1], b[1]) - reach)));
  const j1 = Math.floor(clampTexel(texelZ(Math.max(a[1], b[1]) + reach)));
  const ex = b[0] - a[0];
  const ez = b[1] - a[1];
  const over = 1 / Math.max(1e-9, ex * ex + ez * ez);
  const far = reach * reach * 1.0001;
  for (let j = j0; j <= j1; j += 1) {
    const pz = MAP.z0 + (j + 0.5) * STEP - a[1];
    for (let i = i0; i <= i1; i += 1) {
      const px = MAP.x0 + (i + 0.5) * STEP - a[0];
      const t = Math.min(1, Math.max(0, (px * ex + pz * ez) * over));
      const [dx, dz] = [px - t * ex, pz - t * ez];
      if (dx * dx + dz * dz > far) continue;
      const d = Math.hypot(dx, dz);
      if (d <= reach) write(j * TEXELS + i, d, px * ez > pz * ex ? 1 : -1);
    }
  }
}

/**
 * Where feet have worn the site's lawns to the earth, by the photograph from the air (docs/research/exterior-images.md #74): bare patches under the trees by the
 * walk behind the museum. A line, half its breadth and how bare it is. The trails between the drive and the Needle are finer than a texel: ./way-marks.ts.
 */
const WORN: readonly { readonly line: readonly Point[]; readonly half: number; readonly share: number }[] = [
  { line: [[109, -189], [104.5, -195]], half: 3.4, share: 1 }, { line: [[95.4, -187.5], [95.6, -191]], half: 2, share: 1 }, { line: [[103, -181], [103.6, -185.6]], half: 3, share: 0.8 },
  { line: [[118.3, -193]], half: 1.6, share: 1 }, { line: [[60, -196], [64.6, -200.6]], half: 1.8, share: 1 }, { line: [[33.6, -198.7]], half: 2.4, share: 1 },
  { line: [[-8.7, -224]], half: 1, share: 1 },
];

/** Between the museum and the Great Lawn the wood stands without a clearing (docs/research/surroundings.md [K4]): as far out as this. */
const BELT = -335;

/** The map's bytes: the same every time. */
export function landTexels(): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(TEXELS * TEXELS * 4);
  for (let at = 3; at < data.length; at += 4) data[at] = 128;
  const wearAt = (at: number, share: number): void => {
    data[4 * at + 3] = Math.min(data[4 * at + 3] ?? 0, 128 * (1 - Math.min(1, share)));
  };
  const broad = swells(3, 118);
  const fine = swells(8, 34);
  const wear = swells(21, 19);
  const parkRows = Math.min(TEXELS, Math.ceil(texelZ(PARK_EDGE_Z)));
  const parkFrom = Math.max(0, Math.floor(texelZ(PARK.z0)));
  for (let j = parkFrom; j < parkRows; j += 1) {
    const z = MAP.z0 + (j + 0.5) * STEP;
    const large = broad(j), small = fine(j), worn = wear(j);
    for (let i = 0; i < TEXELS; i += 1) {
      const x = MAP.x0 + (i + 0.5) * STEP;
      const at = 4 * (j * TEXELS + i);
      const inSite = x > SITE_MIN_X && x < SITE_MAX_X && z > SITE_MIN_Z;
      // Woods with clearings: about three quarters of the park outside its lawns and waters (surroundings.md [K1]: half of the whole).
      const thick = (large[i] ?? 0) * 0.62 + (small[i] ?? 0) * 0.38;
      const close = z > BELT ? 0.35 : 0;
      data[at + 2] = inSite ? 0 : 255 * Math.min(1, Math.max(0, (thick - 0.3 + close) * 3.6));
      wearAt(at / 4, Math.max(0, (worn[i] ?? 0) - 0.62) * 0.94);
    }
  }
  for (const { line, half, share } of WORN) {
    for (let k = 0; k + 1 < line.length || k === 0; k += 1) {
      near(line[k] ?? [0, 0], line[k + 1] ?? line[k] ?? [0, 0], half + 1.6, (at, d) => {
        wearAt(at, share * Math.min(1, Math.max(0, (half + 1.6 - d) / 2.2)));
      });
    }
  }
  // How far inside one of the park's roads a texel lies, metres, 0 for none: its blue is then a place across the nearest road.
  const road = new Float32Array(TEXELS * TEXELS);
  const thin = (at: number, share: number): void => {
    if (road[at] === 0) data[4 * at + 2] = Math.min(data[4 * at + 2] ?? 0, 255 * share);
  };
  for (const [k, { at, half }] of LAWNS.entries()) {
    const grow = 14;
    // A lone tree stands here and there on a lawn, but none among the ball fields of the first, the Great Lawn, farther in than its rim.
    const alone = 0.012;
    for (let j = Math.ceil(clampTexel(texelZ(at[1] - half[1] - grow))); j <= clampTexel(texelZ(at[1] + half[1] + grow)); j += 1) {
      for (let i = Math.ceil(clampTexel(texelX(at[0] - half[0] - grow))); i <= clampTexel(texelX(at[0] + half[0] + grow)); i += 1) {
        const u = (MAP.x0 + (i + 0.5) * STEP - at[0]) / half[0];
        const v = (MAP.z0 + (j + 0.5) * STEP - at[1]) / half[1];
        const out = (Math.hypot(u, v) - 1) * Math.min(half[0], half[1]) + 5 * Math.sin(5 * Math.atan2(v, u));
        thin(j * TEXELS + i, Math.max(k === 0 && out < -8 ? 0 : alone, Math.min(1, out / grow)));
      }
    }
  }
  // A softball infield: the quarter circle between the foul lines, bare to about 18 m from where the pitcher stands, 14 m out (the game's own measures).
  const middle = LAWNS[0]?.at ?? [0, 0];
  for (const home of INFIELDS) {
    const away = Math.hypot(middle[0] - home[0], middle[1] - home[1]);
    const [c, s] = [(middle[0] - home[0]) / away, (middle[1] - home[1]) / away];
    near(home, home, 36, (at) => {
      const x = MAP.x0 + ((at % TEXELS) + 0.5) * STEP - home[0];
      const z = MAP.z0 + (Math.floor(at / TEXELS) + 0.5) * STEP - home[1];
      const [out, side] = [x * c + z * s, Math.abs(z * c - x * s)];
      const edge = Math.max(Math.min((out + 2.4 - side) * Math.SQRT1_2, 18 - Math.hypot(out - 14, side)), 3.6 - Math.hypot(out, side));
      wearAt(at, Math.max(0, edge / 1.6 + 0.5));
      if (out > -9) thin(at, 0);
    });
  }
  const pave = (line: readonly Point[], half: number, kind = 0): void => {
    for (let k = 1; k < line.length; k += 1) {
      near(line[k - 1] ?? [0, 0], line[k] ?? [0, 0], half + REACH, (at, d, side) => {
        data[4 * at] = Math.max(data[4 * at] ?? 0, 255 * Math.min(1, 0.5 + (half - d) / (2 * REACH)));
        if (kind > 0) data[4 * at + 3] = Math.max(data[4 * at + 3] ?? 0, 128 + 127 * kind * Math.min(1, Math.max(0, (half + 1.9 - d) / 3)));
        // Trees keep off the way itself; their crowns reach over it.
        thin(at, Math.min(1, Math.max(0, (d - half - (half > 3 ? 2.5 : 1.2)) / 3)));
        const inside = half + 0.5 - d;
        if (kind === 0 || inside <= (road[at] ?? 0)) return;
        road[at] = inside;
        data[4 * at + 2] = 255 * (0.5 + (side * d) / (2 * REACH));
      });
    }
  };
  // The other roads are the transverses, which carry the city's cars and none of the drive's white lines.
  for (const { line, half } of DRIVES) pave(line, half, half === LOOP_HALF ? LOOP : THROUGH);
  for (const { line, half } of PATHS) pave(line, half);
  pave(EAST_DRIVE, EAST_DRIVE_WIDTH / 2, LOOP);
  pave(TRANSVERSE, TRANSVERSE_WIDTH / 2, THROUGH);
  for (const line of FOOTPATHS) pave(line, FOOTPATH_WIDTH / 2);
  // No grass grows between the transverse, its kerb and the footway beside it.
  pave(TRANSVERSE_KERB, FOOTPATH_WIDTH / 2);
  pave([[NEEDLE.x, NEEDLE.z], [NEEDLE.x, NEEDLE.z]], NEEDLE.terrace * Math.cos(Math.PI / 8));
  const x1 = MAP.x0 + MAP.side;
  pave([[MAP.x0 - 50, (SECTION.west + SECTION.east) / 2], [x1 + 50, (SECTION.west + SECTION.east) / 2]], (SECTION.east - SECTION.west) / 2);
  for (const { at, road } of AVENUES) pave([[MAP.x0 - 50, at], [x1 + 50, at]], road / 2);
  pave([[MAP.x0 - 50, PARK_WEST.at], [x1 + 50, PARK_WEST.at]], PARK_WEST.road / 2);
  for (const { at, road } of STREETS) {
    if (at < MAP.x0 - 40 || at > x1 + 40) continue;
    pave([[at, EAST_LINE_Z - 6], [at, RIVER.shore]], road / 2);
    pave([[at, PARK_WEST.at], [at, MAP.z0 - 50]], road / 2);
  }
  for (const { outline } of WATERS) {
    const shore = rounded(outline);
    const zs = shore.map((p) => p[1]);
    const inside = new Set<number>();
    for (let j = Math.ceil(clampTexel(texelZ(Math.min(...zs)))); j <= clampTexel(texelZ(Math.max(...zs))); j += 1) {
      const cuts = crossings(shore, MAP.z0 + (j + 0.5) * STEP);
      for (let c = 0; c + 1 < cuts.length; c += 2) {
        for (let i = Math.ceil(clampTexel(texelX(cuts[c] ?? 0))); i <= clampTexel(texelX(cuts[c + 1] ?? 0)); i += 1) {
          const at = j * TEXELS + i;
          inside.add(at);
          data[4 * at + 1] = 255;
          thin(at, 0);
        }
      }
    }
    const edge = new Map<number, number>();
    shore.forEach((p, k) => {
      near(p, shore[(k + 1) % shore.length] ?? p, REACH, (at, d) => {
        if (d < (edge.get(at) ?? Infinity)) edge.set(at, d);
      });
    });
    for (const [at, d] of edge) {
      const wet = inside.has(at);
      data[4 * at + 1] = 255 * (0.5 + ((wet ? 1 : -1) * d) / (2 * REACH));
      if (!wet) thin(at, d / 6);
    }
  }
  // The ground lies in the shade of the site's own trees.
  for (const { x, z, scale, wide = 1, shape } of PARK_PLANTS) {
    const r = 0.5 * (PARK_ACROSS[shape] ?? 12) * scale * wide;
    near([x, z], [x, z], r, (at, d) => {
      if (road[at] === 0) data[4 * at + 2] = Math.max(data[4 * at + 2] ?? 0, 255 * Math.min(1, 1.6 * (1 - d / r)));
    });
  }
  return data;
}
