/**
 * The ground beyond the site, as meshes (./arrays.ts) that meet its edge vertex for vertex: the park's rolling ground, Fifth Avenue on past both ends with its curbs and
 * wall, the side streets as far as Madison Avenue, and the city's floor out to the rivers. Levels come from ./land.ts. Paving uses the site's own materials
 * where it carries on the site's own surfaces; everything else is the one land material (./land-material.ts).
 */
import { CURB_EAST_Z, CURB_WEST_Z, FIFTH_AVE_CENTRELINE_Z, SITE_MAX_X, SITE_MIN_X, SITE_MIN_Z } from '../model/frame.js';
import { CROSS_STREETS_X, CROSS_STREET_HALF_WIDTH, CURB_REVEAL, EAST_LINE_Z, PARK_EDGE_Z, STREET_PROFILE, parkY } from '../model/site/ground.js';
import { GRID_XS, GRID_ZS } from '../model/site/grid.js';
import { ballOf, indexOf } from './arrays.js';
import type { Arrays } from './arrays.js';
import { AVENUES, GAPS, PARK, RIVER, STREETS, avenueRoadY, avenueWalkEastY, avenueWalkWestY, cityY, wildY } from './land.js';

/** Collects faces for one mesh: corners shared within a face, normals from its shape. */
class Faces {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly index: number[] = [];
  private readonly lay: number[] = [];
  /** What the faces that follow are paved with, for the land material: 0 what the land map says, 1 tar, 2 concrete. */
  paving = 0;

  /** Two triangles over a, b, c, d, seen anticlockwise. */
  quad(a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]): void {
    const [ax = 0, ay = 0, az = 0] = a;
    const [bx = 0, by = 0, bz = 0] = b;
    const [cx = 0, cy = 0, cz = 0] = c;
    const [dx = 0, dy = 0, dz = 0] = d;
    const nx = (cy - ay) * (dz - bz) - (cz - az) * (dy - by);
    const ny = (cz - az) * (dx - bx) - (cx - ax) * (dz - bz);
    const nz = (cx - ax) * (dy - by) - (cy - ay) * (dx - bx);
    const l = Math.hypot(nx, ny, nz) || 1;
    const at = this.position.length / 3;
    this.position.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz);
    for (let k = 0; k < 4; k += 1) this.normal.push(nx / l, ny / l, nz / l);
    this.lay.push(this.paving, this.paving, this.paving, this.paving);
    this.index.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }

  /** A strip of ground that hangs 0.4 m down from 2 mm over the line a–b, seen from both sides and lit as the ground beside it is. */
  skirt(a: readonly number[], b: readonly number[]): void {
    const at = this.position.length / 3;
    const [ax = 0, ay = 0, az = 0] = a;
    const [bx = 0, by = 0, bz = 0] = b;
    this.position.push(ax, ay + 0.002, az, bx, by + 0.002, bz, bx, by - 0.4, bz, ax, ay - 0.4, az);
    for (let k = 0; k < 4; k += 1) this.normal.push(0, 1, 0);
    this.lay.push(this.paving, this.paving, this.paving, this.paving);
    this.index.push(at, at + 1, at + 2, at, at + 2, at + 3, at, at + 2, at + 1, at, at + 3, at + 2);
  }

  /** A level patch [x0, x1] × [z0, z1] on the surface `y`, facing up. */
  floor(x0: number, x1: number, z0: number, z1: number, y: (x: number, z: number) => number): void {
    this.quad([x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0], [x0, y(x0, z0), z0]);
  }

  /**
   * A sheet over the lines xs × zs with shared, smoothed corners, but for the cells `skip` names. Slopes come from the corners' own neighbours; along the
   * sheet's rim from the surface itself, so that sheets which meet there shade alike.
   */
  sheet(xs: readonly number[], zs: readonly number[], y: (x: number, z: number) => number, skip: (x: number, z: number) => boolean = () => false): void {
    const first = this.position.length / 3;
    const [n, m] = [xs.length, zs.length];
    // A corner whose four cells are all skipped is never drawn.
    const cells = zs.slice(1).map((z, j) => xs.slice(1).map((x, i) => !skip((x + (xs[i] ?? x)) / 2, (z + (zs[j] ?? z)) / 2)));
    const drawn = (i: number, j: number): boolean => [[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([a = 0, b = 0]) => cells[j + b]?.[i + a] === true);
    const heights = zs.map((z, j) => xs.map((x, i) => (drawn(i, j) ? y(x, z) : null)));
    const h = 1.5;
    zs.forEach((z, j) => {
      xs.forEach((x, i) => {
        const here = heights[j]?.[i] ?? null;
        const slope = (lo: number | null | undefined, hi: number | null | undefined, span: number, at: () => number): number => (typeof lo === 'number' && typeof hi === 'number' ? (hi - lo) / span : at());
        const sx = here === null ? 0 : slope(heights[j]?.[i - 1], heights[j]?.[i + 1], (xs[i + 1] ?? x) - (xs[i - 1] ?? x), () => (y(x + h, z) - y(x - h, z)) / (2 * h));
        const sz = here === null ? 0 : slope(heights[j - 1]?.[i], heights[j + 1]?.[i], (zs[j + 1] ?? z) - (zs[j - 1] ?? z), () => (y(x, z + h) - y(x, z - h)) / (2 * h));
        const l = Math.hypot(sx, 1, sz);
        this.position.push(x, here ?? 0, z);
        this.normal.push(-sx / l, 1 / l, -sz / l);
        this.lay.push(this.paving);
      });
    });
    for (let j = 0; j + 1 < m; j += 1) {
      for (let i = 0; i + 1 < n; i += 1) {
        if (cells[j]?.[i] !== true) continue;
        const a = first + j * n + i;
        this.index.push(a, a + n, a + n + 1, a, a + n + 1, a + 1);
      }
    }
  }

  build(laid = false): Arrays {
    const { position, normal, lay, index } = this;
    const own = { position: { array: new Float32Array(position), size: 3 }, normal: { array: new Float32Array(normal), size: 3 } };
    return { parts: laid ? { ...own, lay: { array: new Float32Array(lay), size: 1 } } : own, index: indexOf(index, position.length / 3), ball: ballOf(position) };
  }
}

/** Lines from `from` toward `to`: `step` apart at first, each gap `growth` times the one before once past `even` metres, none wider than `most`. */
function lines(from: number, to: number, step: number, even: number, growth: number, most: number): number[] {
  const way = Math.sign(to - from);
  const out = [from];
  let gap = step;
  let at = from;
  while (Math.abs(to - at) > gap * 1.3) {
    at += way * gap;
    out.push(at);
    if (Math.abs(at - from) > even) gap = Math.min(most, gap * growth);
  }
  out.push(to);
  return out;
}

const rising = (values: readonly number[]): number[] => [...new Set(values.map((v) => Math.round(v * 1e4) / 1e4))].sort((a, b) => a - b);

/**
 * The first row of the outer ground is this wide: its inner edge has the site's own corners, its outer edge the coarse grid's. Rounding leaves hairline gaps
 * along both; the skirts that hang there show earth through them, and no sky.
 */
const HEM = 4;

/** The park's level, and west of it a fall to the river. */
const floodY = (x: number, z: number): number => (z < PARK.z0 ? wildY(x, PARK.z0) - Math.max(0, -1000 - z) * 0.018 : wildY(x, z));

/** Twice the earth's radius, metres, a sixth longer for the way the air bends light. */
const EARTH = 14.86e6;

/** The Hudson's shores, by Z: filler. */
const HUDSON = [-2080, -3300] as const;

function landSheet(granite: Faces): Arrays {
  const f = new Faces();
  const x0 = SITE_MIN_X - HEM;
  const x1 = SITE_MAX_X + HEM;
  const z0 = SITE_MIN_Z - HEM;
  // The coarse grid's lines beside the site are every few of the site's own, so that each of its corners is one of the hem's.
  const some = (table: readonly number[], from: number, to: number): number[] =>
    table.reduce<number[]>((out, v) => (v - (out[out.length - 1] ?? v) > 6.4 && to - v > 6.4 ? [...out, v] : out), [from]).concat(to);
  const inner = some(GRID_XS, x0, x1);
  const deep = some(GRID_ZS, z0, PARK_EDGE_Z);
  const xs = rising([...lines(x0, -2400, 8, 110, 1.16, 70), ...inner, ...lines(x1, 2700, 8, 110, 1.16, 70), PARK.x0, PARK.x1, ...GAPS.flat()]);
  const zs = rising([...lines(z0, PARK.z0, 8, 110, 1.12, 26), ...deep]);
  f.sheet(xs, zs, floodY, (x, z) => x > x0 && x < x1 && z > z0);
  // The hem: from the site's own edge corners to the coarse grid, straight between its corners there.
  const coarse = (table: readonly number[], v: number, y: (v: number) => number): number => {
    const k = Math.max(1, table.findIndex((t) => t >= v - 1e-6));
    const a = table[k - 1] ?? v;
    const b = table[k] ?? v;
    const t = Math.min(1, Math.max(0, (v - a) / (b - a || 1)));
    return y(a) * (1 - t) + y(b) * t;
  };
  const hemX = rising([SITE_MIN_X, ...GRID_XS.filter((x) => x > SITE_MIN_X && x < SITE_MAX_X), SITE_MAX_X]);
  for (let k = 0; k + 1 < hemX.length; k += 1) {
    const [a = 0, b = 0] = [hemX[k], hemX[k + 1]];
    // The hem fans out to the coarse grid's corners at its two ends.
    const wide = (x: number): number => (x === SITE_MIN_X ? x0 : x === SITE_MAX_X ? x1 : x);
    const y = (x: number): number => coarse(inner, wide(x), (v) => floodY(v, z0));
    const p = [[a, parkY(a, SITE_MIN_Z), SITE_MIN_Z], [b, parkY(b, SITE_MIN_Z), SITE_MIN_Z], [wide(b), y(b), z0], [wide(a), y(a), z0]] as const;
    f.quad(p[0], p[1], p[2], p[3]);
    f.skirt(p[0], p[1]);
    f.skirt(p[2], p[3]);
  }
  const hemZ = rising([SITE_MIN_Z, ...GRID_ZS.filter((z) => z > SITE_MIN_Z && z < PARK_EDGE_Z), PARK_EDGE_Z]);
  for (let k = 0; k + 1 < hemZ.length; k += 1) {
    const [a = 0, b = 0] = [hemZ[k], hemZ[k + 1]];
    const wide = (z: number): number => (z === SITE_MIN_Z ? z0 : z);
    for (const [edge, out] of [[SITE_MIN_X, x0], [SITE_MAX_X, x1]] as const) {
      const y = (z: number): number => coarse(deep, wide(z), (v) => floodY(out, v));
      const p = [[edge, parkY(edge, a), a], [edge, parkY(edge, b), b], [out, y(b), wide(b)], [out, y(a), wide(a)]] as const;
      if (out < edge) f.quad(p[3], p[2], p[1], p[0]);
      else f.quad(p[0], p[1], p[2], p[3]);
      f.skirt(p[0], p[1]);
      f.skirt(p[2], p[3]);
    }
  }
  // West of the park, and the land past its two ends, out to the rivers and beyond, as far as the page draws: from the air the horizon then stands where the earth's
  // curve puts it, not where the ground ends.
  const wide = rising([-22000, -14000, -9000, -5200, -3600, ...lines(-2400, 2700, 90, 9999, 1, 90), 4200, 6500, 9000, 14000, 22000]);
  const curved = (y: (x: number, z: number) => number) => (x: number, z: number): number => y(x, z) - Math.max(0, Math.hypot(x, z) - 4200) ** 2 / EARTH;
  const west = (x: number, z: number): number => (z < HUDSON[0] ? RIVER.y : Math.max(RIVER.y + 1, floodY(Math.min(PARK.x1, Math.max(PARK.x0, x)), z)));
  f.sheet(wide, [-22000, -14000, -9000, -5000, HUDSON[1], HUDSON[0] - 2, HUDSON[0], -1700, -1350, -1080, -960, -880, PARK.z0], curved(west));
  const ends = (x: number, z: number): number => floodY(Math.min(PARK.x1, Math.max(PARK.x0, x)), z);
  f.sheet([-22000, -14000, -9000, -5200, -3600, -2400], [PARK.z0, -500, -200, PARK_EDGE_Z], curved(ends));
  f.sheet([2700, 4200, 6500, 9000, 14000, 22000], [PARK.z0, -500, -200, PARK_EDGE_Z], curved(ends));
  // The city east of Madison, and of the near blocks' two ends.
  const far = (AVENUES[0]?.at ?? 190) + 12.2;
  f.sheet(wide, [far, 262, 330, 420, 520, 640, 800, 1000, 1200, 1450, RIVER.shore], curved(cityY));
  f.sheet(rising(wide.filter((x) => x < NEAR[0]).concat(NEAR[0])), [EAST_LINE_Z, 120, far], curved(cityY));
  f.sheet(rising(wide.filter((x) => x > NEAR[1]).concat(NEAR[1])), [EAST_LINE_Z, 120, far], curved(cityY));
  const [island0, island1] = RIVER.island;
  const shoreY = RIVER.y + 3.2;
  const over = (_: number, z: number): number => (z > RIVER.shore + 1 && z < island0) || (z > island1 && z < RIVER.far) ? RIVER.y : shoreY;
  f.sheet(wide, [RIVER.shore, RIVER.shore + 2, island0 - 1, island0 + 1, island1 - 1, island1 + 1, RIVER.far - 1, RIVER.far + 1, 4200, 9000, 14000, 22000], curved((x, z) => (z <= RIVER.shore ? cityY(x, z) : over(x, z))));
  // The avenue's blocks past the corridor's two ends lie at the far sheets' level.
  f.sheet([-22000, -14000, -9000, -5200, CORRIDOR[0]], [PARK_EDGE_Z, EAST_LINE_Z], curved((x, z) => avenueWalkEastY(x, z) - 0.05));
  f.sheet([CORRIDOR[1], 6500, 9000, 14000, 22000], [PARK_EDGE_Z, EAST_LINE_Z], curved((x, z) => avenueWalkEastY(x, z) - 0.05));
  nearBlocks(f, granite, streetEdges());
  return f.build(true);
}

/** The avenue is built with curbs this far, by X, and the blocks behind its east side this far. */
const CORRIDOR = [-2400, 2700] as const;
const NEAR = [-420, 420] as const;
const CURB = 0.18;

interface Pavings {
  readonly asphalt: Arrays;
  readonly sidewalk: Arrays;
  /** Curb stones. */
  readonly granite: Arrays;
  /** The park's wall along the avenue. */
  readonly wall: Arrays;
  /** Lane lines and crosswalks. */
  readonly paint: Arrays;
}

const inStreet = (x: number): boolean => STREETS.some((s) => Math.abs(x - siteStreet(s.at)) < roadHalf(s));
/** The site's own streets lie where src/model/site/ground.ts puts them, within a metre of the measured gaps. */
const siteStreet = (at: number): number => CROSS_STREETS_X.find((x) => Math.abs(x - at) < 1.5) ?? at;
const roadHalf = (s: { readonly road: number }): number => (s.road < 11 ? CROSS_STREET_HALF_WIDTH : s.road / 2);

const streetEdges = (): number[] => STREETS.flatMap((s) => [siteStreet(s.at) - roadHalf(s), siteStreet(s.at) + roadHalf(s)]);

/** Whether the park's wall stands along the avenue from x0 to x1. */
const walled = (x0: number, x1: number): boolean => x1 > x0 && x1 < 1300 && x0 > -1300 && !GAPS.some(([from, to]) => (x0 + x1) / 2 > from && (x0 + x1) / 2 < to);

/** A length of the park's wall, 0.45 m thick, 0.9 m over the sidewalk and 0.3 over the lawn behind it, as src/model/site/avenue.ts builds it; `ends` tells which of its ends stand free. */
function wallAlong(wall: Faces, x0: number, x1: number, ends: readonly [boolean, boolean]): void {
  const top = (x: number): number => Math.max(avenueWalkWestY(x, PARK_EDGE_Z) + 0.9, wildY(x, PARK_EDGE_Z - 0.225) + 0.3);
  const foot = (x: number): number => avenueWalkWestY(x, PARK_EDGE_Z) - 0.5;
  const [a, b] = [PARK_EDGE_Z - 0.45, PARK_EDGE_Z];
  wall.quad([x0, foot(x0), b], [x1, foot(x1), b], [x1, top(x1), b], [x0, top(x0), b]);
  wall.quad([x0, top(x0), b], [x1, top(x1), b], [x1, top(x1), a], [x0, top(x0), a]);
  wall.quad([x1, foot(x1), a], [x0, foot(x0), a], [x0, top(x0), a], [x1, top(x1), a]);
  if (ends[0]) wall.quad([x0, foot(x0), a], [x0, foot(x0), b], [x0, top(x0), b], [x0, top(x0), a]);
  if (ends[1]) wall.quad([x1, foot(x1), b], [x1, foot(x1), a], [x1, top(x1), a], [x1, top(x1), b]);
}

function pavings(granite: Faces): Pavings {
  const asphalt = new Faces();
  const sidewalk = new Faces();
  const wall = new Faces();
  const paint = new Faces();
  const edges = streetEdges();
  const curbs = (x0: number, x1: number): void => {
    const lip = (x: number, z: number): number => avenueWalkWestY(x, z) + 0.01;
    granite.floor(x0, x1, CURB_WEST_Z - CURB, CURB_WEST_Z, lip);
    granite.quad([x0, avenueRoadY(x0, CURB_WEST_Z) - 0.05, CURB_WEST_Z], [x1, avenueRoadY(x1, CURB_WEST_Z) - 0.05, CURB_WEST_Z], [x1, lip(x1, CURB_WEST_Z), CURB_WEST_Z], [x0, lip(x0, CURB_WEST_Z), CURB_WEST_Z]);
  };
  // Fifth Avenue past the site's ends.
  for (const side of [0, 1] as const) {
    const from = side === 0 ? SITE_MIN_X + 0.05 : SITE_MAX_X - 0.05;
    const to = CORRIDOR[side];
    const xs = rising([...lines(from, to, 12, 300, 1.2, 80), ...[...edges, ...GAPS.flat()].filter((x) => (side === 0 ? x < from && x > to : x > from && x < to))]);
    for (let k = 0; k + 1 < xs.length; k += 1) {
      const [x0 = 0, x1 = 0] = [xs[k], xs[k + 1]];
      const street = inStreet((x0 + x1) / 2);
      sidewalk.floor(x0, x1, PARK_EDGE_Z, CURB_WEST_Z - CURB, avenueWalkWestY);
      curbs(x0, x1);
      asphalt.floor(x0, x1, CURB_WEST_Z, FIFTH_AVE_CENTRELINE_Z, avenueRoadY);
      asphalt.floor(x0, x1, FIFTH_AVE_CENTRELINE_Z, CURB_EAST_Z, avenueRoadY);
      if (street) {
        asphalt.floor(x0, x1, CURB_EAST_Z, EAST_LINE_Z, avenueRoadY);
        for (const x of [x0, x1]) {
          if (edges.some((e) => Math.abs(e - x) < 1e-3)) step(granite, x, CURB_EAST_Z, EAST_LINE_Z, x === x0 ? 1 : -1);
        }
      } else {
        sidewalk.floor(x0, x1, CURB_EAST_Z + CURB, EAST_LINE_Z, avenueWalkEastY);
        const lip = (x: number, z: number): number => avenueWalkEastY(x, z) + 0.01;
        granite.floor(x0, x1, CURB_EAST_Z, CURB_EAST_Z + CURB, lip);
        granite.quad([x1, avenueRoadY(x1, CURB_EAST_Z) - 0.05, CURB_EAST_Z], [x0, avenueRoadY(x0, CURB_EAST_Z) - 0.05, CURB_EAST_Z], [x0, lip(x0, CURB_EAST_Z), CURB_EAST_Z], [x1, lip(x1, CURB_EAST_Z), CURB_EAST_Z]);
      }
      // On the site's edge its own wall goes on from this one.
      if (walled(x0, x1)) wallAlong(wall, x0, x1, [x0 !== from && !walled(xs[k - 1] ?? x0, x0), x1 !== from && !walled(x1, xs[k + 2] ?? x1)]);
      // Where a way comes in, the park's ground meets the sidewalk's edge.
      else granite.quad([x0, avenueWalkWestY(x0, PARK_EDGE_Z) - 0.05, PARK_EDGE_Z], [x1, avenueWalkWestY(x1, PARK_EDGE_Z) - 0.05, PARK_EDGE_Z], [x1, wildY(x1, PARK_EDGE_Z) + 0.01, PARK_EDGE_Z], [x0, wildY(x0, PARK_EDGE_Z) + 0.01, PARK_EDGE_Z]);
    }
    // Lane lines, on from the site's (src/model/site/avenue.ts), and a crosswalk at each side of a street.
    const lift = (x: number, z: number): number => avenueRoadY(x, z) + 0.008;
    const crossing = edges.filter((x) => (side === 0 ? x < from && x > -900 : x > from && x < 900)).map((x) => x + (inStreet(x + 0.1) ? -2.6 : 2.6));
    for (const c of crossing) for (let z = CURB_WEST_Z + 0.4; z + 0.6 < CURB_EAST_Z - 0.2; z += 1.2) paint.floor(c - 1.8, c + 1.8, z, z + 0.6, lift);
    for (let k = 1; k < 58; k += 1) {
      const x = side === 0 ? SITE_MIN_X + 2 - 12 * k : SITE_MAX_X + 3 + 12 * (k - 1);
      if (crossing.some((c) => Math.abs(c - x - 1.5) < 4)) continue;
      for (const z of [31.72, 34.52, 37.32, 40.12]) paint.floor(x, x + 3, z - 0.06, z + 0.06, lift);
    }
  }
  return { asphalt: asphalt.build(), sidewalk: sidewalk.build(), granite: granite.build(), wall: wall.build(), paint: paint.build() };
}

/** A curb along X = x from z0 to z1 beside a street that lies to its +X (`way` 1) or −X side. */
function step(granite: Faces, x: number, z0: number, z1: number, way: 1 | -1): void {
  const top = (z: number): number => (z <= EAST_LINE_Z ? avenueWalkEastY(x, z) : cityY(x, z)) + 0.01;
  const low = (z: number): number => top(z) - CURB_REVEAL - 0.06;
  const back = x - way * CURB;
  if (way > 0) {
    granite.quad([x, low(z1), z1], [x, low(z0), z0], [x, top(z0), z0], [x, top(z1), z1]);
    granite.quad([back, top(z1), z1], [x, top(z1), z1], [x, top(z0), z0], [back, top(z0), z0]);
  } else {
    granite.quad([x, low(z0), z0], [x, low(z1), z1], [x, top(z1), z1], [x, top(z0), z0]);
    granite.quad([x, top(z1), z1], [back, top(z1), z1], [back, top(z0), z0], [x, top(z0), z0]);
  }
}

/** The side streets and sidewalks from the avenue's building line past Madison Avenue, on the avenue's grade. */
function nearBlocks(land: Faces, granite: Faces, edges: readonly number[]): void {
  const madison = AVENUES[0] ?? { at: 190, road: 16.5, gap: 24.4 };
  const west = madison.at - madison.road / 2;
  const east = madison.at + madison.road / 2;
  const end = madison.at + madison.gap / 2;
  const inside = edges.filter((x) => x > NEAR[0] && x < NEAR[1]);
  const xs = rising([...NEAR, ...inside, ...STREET_PROFILE.map(([x]) => x), ...Array.from({ length: 21 }, (_, k) => NEAR[0] + 42 * k).filter((x) => inside.every((e) => Math.abs(e - x) > 1.5))]);
  const road = (x: number, z: number): number => cityY(x, z) - CURB_REVEAL;
  for (let k = 0; k + 1 < xs.length; k += 1) {
    const [x0 = 0, x1 = 0] = [xs[k], xs[k + 1]];
    if (inStreet((x0 + x1) / 2)) {
      land.paving = 1;
      land.floor(x0, x1, EAST_LINE_Z, west, road);
      land.floor(x0, x1, east, end, road);
    } else {
      land.paving = 2;
      land.floor(x0, x1, EAST_LINE_Z, west - CURB, cityY);
      land.floor(x0, x1, east + CURB, end, cityY);
      const lip = (x: number, z: number): number => cityY(x, z) + 0.01;
      granite.floor(x0, x1, west - CURB, west, lip);
      granite.floor(x0, x1, east, east + CURB, lip);
      granite.quad([x0, road(x0, west), west], [x1, road(x1, west), west], [x1, lip(x1, west), west], [x0, lip(x0, west), west]);
      granite.quad([x1, road(x1, east), east], [x0, road(x0, east), east], [x0, lip(x0, east), east], [x1, lip(x1, east), east]);
    }
    land.paving = 1;
    land.floor(x0, x1, west, east, road);
  }
  for (const x of inside) {
    const way = inStreet(x + 0.1) ? 1 : -1;
    step(granite, x, EAST_LINE_Z, west, way);
    step(granite, x, east, end, way);
  }
}

export interface OuterGround extends Pavings {
  readonly land: Arrays;
}

export function outerGround(): OuterGround {
  const curbs = new Faces();
  const land = landSheet(curbs);
  return { land, ...pavings(curbs) };
}
