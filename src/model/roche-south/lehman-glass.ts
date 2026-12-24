/**
 * The Lehman Wing's glass, last in its chapter: the sloped glazing over the gallery ring with the triangle at each end that turns it round to the terraces, the
 * lean-to along the old front of 1880, and the pyramid over the court.
 *
 * The glass is one material, clear from inside and a blue mirror from outside (../roofscape/sky-glass.ts), and every opening has a sheet of its own panes. The
 * ring's bars are drawn on it, since shades hide them from below, and so are the white caps over the lean-to's rafters; those rafters and the pyramid's bars are
 * built, in the wing's own material (lehman-finish.ts).
 * Grids: interior-images.md #P9 for the pyramid, exterior-images.md #61 and #62 for the lean-to, the architects' aerial photograph (exterior.md section 7)
 * for the ring and for all of them from outside.
 */
import { Vector3, type BufferGeometry } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { MeshBuilder, polygonNormal } from '../lib/builder.js';
import { sheet } from '../lib/index.js';
import { BAYS, skyGlass, type Bay } from '../roofscape/sky-glass.js';
import {
  BAND_HIGH, BAND_HIGH_Y, BAND_LOW, COURT_X, COURT_Z, LEAN_FOOT, LEAN_HEAD, LEHMAN_APEX_Y, LEHMAN_BAND_LOW_Y, leanY, PYRAMID_FOOT, PYRAMID_FOOT_Y, RECESS, TERRACE_CORNER,
} from './lehman-plan.js';
import { fitOut, PLAIN, skin } from './lehman-finish.js';
import { Fit } from './lehman-fit.js';
import type { Skin, V3 } from './lehman-run.js';
import type { P2 } from './poly.js';
import { at } from './shapes.js';

const CHAPTER = 'roche-steps-lehman-1975' as const;
const YEAR = '1975';

type Vec = [number, number, number];
const add = (a: V3, b: V3): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: V3, s: number): Vec => [a[0] * s, a[1] * s, a[2] * s];
const mix = (a: V3, b: V3, t: number): Vec => add(a, scale(sub(b, a), t));
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function cross(a: V3, b: V3): Vec {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
const unit = (a: V3): Vec => scale(a, 1 / Math.hypot(a[0], a[1], a[2]));
/** Outward (upward) unit normal of the face a, b, c. */
function upNormal(a: V3, b: V3, c: V3): Vec {
  const n = unit(cross(sub(b, a), sub(c, a)));
  return n[1] < 0 ? scale(n, -1) : n;
}
const lift = (p: P2, y: number): Vec => [p[0], y, p[1]];

const KINDS = Object.keys(BAYS);

/** A sheet of flat panes. A pane's uv says which of sky-glass.ts's kinds it is (a hundred to a kind in v) and where on the drawn bars a point lies. */
class Panes {
  private readonly builder = new MeshBuilder();
  private count = 0;

  /**
   * A pane with these corners, either way round, its face up; `place` gives a corner's metres along and up in the kind's own bays. Corners that run
   * counter-clockwise seen from above may come with the way they face, which saves finding it.
   */
  barred(bay: Bay, corners: readonly V3[], place: (p: V3) => readonly [number, number], up?: Vector3): void {
    let points = corners.map((p) => new Vector3(...p));
    if (!up && polygonNormal(points).y < 0) points = points.reverse();
    const n = up ?? polygonNormal(points);
    const kind = 100 * KINDS.indexOf(bay);
    const first = points.map((p) => {
      const [u, v] = place([p.x, p.y, p.z]);
      return this.builder.vertexAt(p, n, u, v + kind);
    });
    for (let k = 1; k + 1 < first.length; k++) this.builder.triangle(first[0] ?? 0, first[k] ?? 0, first[k + 1] ?? 0);
  }

  /** A single pane between built bars: all of it lies in the middle of one drawn bay, a new one each time, so no bar is drawn and no two panes tilt alike. */
  single(corners: readonly V3[], bay: Bay = 'lean', up?: Vector3): void {
    const { bar: wide, cross: high } = BAYS[bay];
    const middle = [(this.count++ + 0.5) * wide, high / 2] as const;
    this.barred(bay, corners, () => middle, up);
  }

  build(): BufferGeometry {
    return sheet(this.builder.build());
  }
}

/** Pale grey caps toward the sky, thin light lines in the aerial photograph, and white ones on the pyramid's bright side; under the glass a paint of the limestone's colour, and white on the lean-to (#62). */
const CAP = skin('paint', '#9fa8b0');
const BRIGHT_CAP = skin('paint', '#eef2f5');
const PAINT = skin('paint', '#beb5a5');
const WHITE = skin('paint', '#dcdfe0');
/**
 * A steel bar along a line on the glass: how wide it is, how deep it hangs under the glass, how far it stands over it, and what its sides and its underside miss
 * of the day around it. P9 and exterior-images.md #60 show the pyramid's bars dark grey-brown against the sky, a twelfth as bright as where the sun meets them,
 * for they see the court below and one another; #62 has the lean-to's pale.
 */
interface Bar {
  readonly wide: number;
  readonly deep: number;
  readonly proud: number;
  readonly missed?: readonly [side: number, under: number];
  readonly paint?: Skin;
  readonly cap?: Skin;
}
const along = (bars: Fit, a: V3, b: V3, normal: V3, { wide, deep, proud, missed: [beside, under] = [0.55, 0.82], paint = PAINT, cap = CAP }: Bar): void => {
  const long = Math.hypot(...sub(b, a));
  const e = unit(sub(b, a));
  const n = unit(sub(normal, scale(e, dot(normal, e))));
  const side = scale(cross(e, n), wide / 2);
  const [top, bottom] = [scale(n, proud), scale(n, -deep)];
  /** An end's corners: over the glass on this side of the bar and on the other, and under it on the other and on this. */
  const corners = (end: V3): readonly [Vec, Vec, Vec, Vec] => {
    const [near, far] = [add(end, side), sub(end, side)];
    return [add(near, top), add(far, top), add(far, bottom), add(near, bottom)];
  };
  const [[a0, a1, a2, a3], [b0, b1, b2, b3]] = [corners(a), corners(b)];
  const face = (p: V3, q: V3, r: V3, t: V3, own: Skin, missed: number, l: number, h: number): void => {
    bars.face([p, q, r, t], [[0, 0], [l, 0], [l, h], [0, h]], own, [missed, missed, missed, missed]);
  };
  const high = proud + deep;
  face(a0, b0, b1, a1, cap, 0, long, wide);
  face(a2, b2, b3, a3, paint, under, long, wide);
  face(a3, b3, b0, a0, paint, beside, long, high);
  face(b2, a2, a1, b1, paint, beside, long, high);
  face(a2, a3, a0, a1, paint, beside, wide, high);
  face(b3, b2, b1, b0, paint, beside, wide, high);
};

// --- The pyramid ------------------------------------------------------------------------------------------------------------------------

/** M (P9): eight equal rows; four broad faces with sixteen bays along the foot, four narrow ones with four; both lines of bars meet on the hips. */
export const ROWS = 8;
export const BROAD_BAYS = 16;
export const NARROW_BAYS = 4;
/** M (P9): flat bars of pale steel, the level ones the deepest; two of a broad face's rafters are heavier. */
const PURLIN: Bar = { wide: 0.1, deep: 0.28, proud: 0.03 };
const RAFTER: Bar = { wide: 0.08, deep: 0.16, proud: 0.03 };
const HEAVY: Bar = { wide: 0.16, deep: 0.24, proud: 0.03 };
const HIP: Bar = { wide: 0.2, deep: 0.3, proud: 0.05 };
const FOOT: Bar = { wide: 0.16, deep: 0.24, proud: 0.05 };

/** The faces that look west, one of the pyramid's narrow sides and the middle one of the ring's five, mirror the bright sky beside the sun in the aerial photograph: four times the others' brightness. */
const PALE: Bay = 'flight';
const PALE_FACE = 2;
const PALE_SIDE = PYRAMID_FOOT.findIndex(([, z], i) => {
  const next = PYRAMID_FOOT[(i + 1) % PYRAMID_FOOT.length] ?? [0, 0];
  return Math.abs(next[1] - z) < 1e-6 && z < COURT_Z;
});

interface Glazed {
  readonly panes: BufferGeometry;
  readonly bars: Fit;
}
/** How many corners the pyramid's bars have and the others', near enough. */
const [PYRAMID_ROOM, ROOM] = [3600, 1600] as const;

const APEX: Vec = [COURT_X, LEHMAN_APEX_Y, COURT_Z];
const corner = (i: number): Vec => lift(PYRAMID_FOOT[i % PYRAMID_FOOT.length] ?? [0, 0], PYRAMID_FOOT_Y);

/** The pyramid's face from corner `i` of its foot to the next, a broad one where `i` is odd. */
class Side {
  readonly a: Vec;
  readonly b: Vec;
  readonly normal: Vec;
  readonly half: number;
  private readonly middle: Vec;
  private readonly bay: Vec;

  constructor(readonly i: number) {
    this.a = corner(i);
    this.b = corner(i + 1);
    this.normal = upNormal(this.a, this.b, APEX);
    this.half = (i % 2 === 1 ? BROAD_BAYS : NARROW_BAYS) / 2;
    this.middle = mix(this.a, this.b, 0.5);
    this.bay = scale(sub(this.b, this.a), 1 / (2 * this.half));
  }

  /** How many bays from the middle a row's ends lie, on the hips. */
  reach(row: number): number {
    return this.half * (1 - row / ROWS);
  }

  /** A point of the face, `x` bays from its middle, `row` rows up. */
  on(x: number, row: number): Vec {
    return add(mix(this.middle, APEX, row / ROWS), scale(this.bay, x));
  }

  /** Its bars: along the foot, up the hip from its first corner, its purlins and its rafters. `bright` says whether they have white caps, and whether the hip has. */
  bars(fit: Fit, [bright, hip]: readonly [boolean, boolean]): void {
    const { a, normal, half } = this;
    const capped = (bar: Bar, white = bright): Bar => (white ? { ...bar, cap: BRIGHT_CAP } : bar);
    along(fit, a, this.b, normal, capped(FOOT));
    along(fit, a, APEX, unit(add(normal, upNormal(corner(this.i + PYRAMID_FOOT.length - 1), a, APEX))), capped(HIP, hip));
    for (let row = 1; row < ROWS; row++) along(fit, this.on(-this.reach(row), row), this.on(this.reach(row), row), normal, capped(PURLIN));
    for (let x = 1 - half; x < half; x++) along(fit, this.on(x, 0), this.on(x, ROWS * (1 - Math.abs(x) / half)), normal, capped(half > 2 && Math.abs(x) === 2 ? HEAVY : RAFTER));
  }

  /** A pane in every opening. */
  panes(panes: Panes): void {
    const up = new Vector3(...this.normal);
    /** Whether a turn from the foot to the apex runs counter-clockwise seen from above. */
    const turn = Math.sign(dot(cross(sub(this.b, this.a), sub(APEX, this.a)), this.normal));
    for (let row = 0; row < ROWS; row++) {
      const [low, high] = [this.reach(row), this.reach(row + 1)];
      for (let x = 0; x < low - 1e-6; x++) {
        for (const side of [-1, 1]) {
          const [x0, x1] = [side * x, side * Math.min(x + 1, low)];
          const corners = [this.on(x0, row), this.on(x1, row), ...(x < high - 1e-6 ? [this.on(side * Math.min(x + 1, high), row + 1)] : []), this.on(side * Math.min(x, high), row + 1)];
          panes.single(side * turn > 0 ? corners : corners.reverse(), this.i === PALE_SIDE ? PALE : 'lean', up);
        }
      }
    }
  }
}

/** The pyramid: a narrow and a broad side are a quarter of it, and the quarter without white caps is drawn once and turned twice. */
export function pyramid(): Glazed {
  const panes = new Panes();
  const bars = new Fit(PYRAMID_ROOM);
  const sides = PYRAMID_FOOT.map((_, i) => new Side(i));
  for (const side of sides) side.panes(panes);
  const quarter = (k: number, bright: boolean): void => {
    for (const j of [0, 1] as const) sides[(PALE_SIDE + 2 * k + j) % sides.length]?.bars(bars, [bright && j === 0, bright]);
  };
  quarter(0, true);
  const start = bars.mark;
  quarter(1, false);
  const drawn = bars.mark;
  const middle: P2 = [COURT_X, COURT_Z];
  for (const k of [1, 2]) bars.again(start, drawn, middle, middle, (-k * Math.PI) / 2);
  return { panes: panes.build(), bars };
}

// --- The ring and the lean-to -----------------------------------------------------------------------------------------------------------

/** M (the aerial photograph): the ring's bays are as narrow as the pyramid's, and it too has eight rows. */
const RING_BAY = 0.724;
/** A choice, from the pale lines at the hips there. */
const RING_HIP: Bar = { wide: 0.16, deep: 0.12, proud: 0.05 };
const RING_EDGE: Bar = { wide: 0.12, deep: 0.12, proud: 0.03 };
/** M (#62): the lean-to has forty bays, eight to an arch, and three rows; its rafters stand 0.1 m deep under the glass, darker than the panes between them. */
const LEAN_BAYS = 40;
const LEAN_ROWS = 3;
const LEAN_RAFTER: Bar = { wide: 0.05, deep: 0.1, proud: -0.005, missed: [0.35, 0.7], paint: WHITE };
const LEAN_CROSS: Bar = { wide: 0.06, deep: 0.11, proud: -0.005, missed: [0.3, 0.6], paint: WHITE };
const LEAN_EDGE: Bar = { wide: 0.12, deep: 0.14, proud: 0.04, missed: [0.2, 0.5], paint: WHITE };
/** The lean-to's ends west of the wings' front, over the link's walls: |X|, and Z where they stop at that front. */
const LEAN_END = { x: 15.4, z: RECESS.z0 - 0.15 } as const;

/** A face of the ring with a level edge a–b: bars square to it, a whole even number of bays along it, and level ones in eight rows from it to the point `far`. */
function ringFace(panes: Panes, a: V3, b: V3, far: V3, corners: readonly V3[], bay: Bay = 'park'): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const e = unit(sub(b, a));
  const n = upNormal(a, b, far);
  const g = unit(cross(n, e));
  const rows = dot(sub(far, a), g) / ROWS;
  const pitch = long / (2 * Math.round(long / RING_BAY / 2));
  const middle = mix(a, b, 0.5);
  const { bar: wide, cross: high } = BAYS[bay];
  panes.barred(bay, corners, (p) => {
    const d = sub(p, middle);
    return [(dot(d, e) / pitch) * wide, (dot(d, g) / rows) * high];
  });
}

/** The gallery ring's glazing: five flat faces from the rim round the court down to the curb outside, and a triangle at each end up to the terrace's corner. */
function ring(panes: Panes, bars: Fit): void {
  const high = BAND_HIGH.map((p) => lift(p, BAND_HIGH_Y));
  const low = BAND_LOW.map((p) => lift(p, LEHMAN_BAND_LOW_Y));
  const none: Vec = [0, 0, 0];
  let before: Vec | null = null;
  for (let i = 0; i + 1 < high.length; i++) {
    const [q0 = none, q1 = none] = [high[i], high[i + 1]];
    const [p0 = none, p1 = none] = [low[i], low[i + 1]];
    const normal = upNormal(q0, p0, p1);
    ringFace(panes, p0, p1, q0, [q0, q1, p1, p0], i === PALE_FACE ? PALE : 'park');
    along(bars, p0, p1, normal, RING_EDGE);
    along(bars, q0, q1, normal, RING_EDGE);
    along(bars, p0, q0, before ? unit(add(normal, before)) : normal, RING_HIP);
    if (i + 2 === high.length) along(bars, p1, q1, normal, RING_HIP);
    before = normal;
  }
  for (const [i, way] of [[0, 1], [high.length - 1, -1]] as const) {
    const [top = none, toe = none] = [high[i], low[i]];
    const corner: Vec = [way * TERRACE_CORNER[0], BAND_HIGH_Y, TERRACE_CORNER[1]];
    ringFace(panes, top, corner, toe, [top, corner, toe]);
  }
}

/** The lean-to along the old front, from the curb on the terraces up to the front's cornice. */
function leanTo(panes: Panes, bars: Fit): void {
  const [z0, z1] = [LEAN_FOOT[0], LEAN_HEAD[0]];
  const on = (x: number, z: number): Vec => [x, leanY(z), z];
  const normal = upNormal(on(0, z0), on(1, z0), on(0, z1));
  const pitch = (2 * RECESS.half) / LEAN_BAYS;
  for (let j = 0; j <= LEAN_BAYS; j++) {
    const x = j * pitch - RECESS.half;
    along(bars, on(x, z0), on(x, z1), normal, LEAN_RAFTER);
  }
  // A cap drawn over every rafter, and none across.
  const { bar: wide, cross: high } = BAYS.lean;
  panes.barred('lean', [on(-RECESS.half, z0), on(RECESS.half, z0), on(RECESS.half, z1), on(-RECESS.half, z1)], ([x]) => [((x + RECESS.half) / pitch) * wide, high / 2]);
  for (let k = 0; k <= LEAN_ROWS; k++) {
    const z = z0 + ((z1 - z0) * k) / LEAN_ROWS;
    const end = k === 0 ? LEAN_END.x : RECESS.half;
    along(bars, on(-end, z), on(end, z), normal, k === 0 || k === LEAN_ROWS ? LEAN_EDGE : LEAN_CROSS);
  }
  for (const way of [-1, 1]) {
    const [a, b] = [way * RECESS.half, way * LEAN_END.x];
    panes.single([on(a, z0), on(b, z0), on(b, LEAN_END.z), on(a, LEAN_END.z)]);
    along(bars, on(b, z0), on(b, LEAN_END.z), normal, LEAN_EDGE);
  }
}

function place(kit: Kit, { panes, bars }: Glazed): void {
  kit.add(panes, skyGlass, at(0, 0, 0));
  kit.add(bars.build(), fitOut, at(0, 0, 0), PLAIN);
}

export const lehmanGlassSteps: readonly StepDef[] = [
  {
    id: 'lehman-gallery-glass',
    chapter: CHAPTER,
    year: YEAR,
    title: 'Glass over the gallery ring and the lobby',
    detail: 'Sloped glazing over the galleries round the court, and a lean-to of glass along the old brick front, from the wing’s roof up to its cornice.',
    build: (kit) => {
      const panes = new Panes();
      const bars = new Fit(ROOM);
      ring(panes, bars);
      leanTo(panes, bars);
      place(kit, { panes: panes.build(), bars });
    },
  },
  {
    id: 'lehman-pyramid',
    chapter: CHAPTER,
    year: YEAR,
    title: 'The glass pyramid over the court',
    detail: 'Eight glazed faces on a grid of steel bars rise 8.4 m from a gutter inside the court’s rim to one apex, 24.5 m above Fifth Avenue grade.',
    build: (kit) => {
      place(kit, pyramid());
    },
  },
];
