/**
 * The Grand Staircase below the second floor (1901): the two flights between side walls of rusticated ashlar, tall courses and low ones in turn with a sunk
 * joint round every stone, an arch in each wall at the foot of the stair into the galleries there, over which the courses bend down as a fan of long
 * voussoirs; and the shelf that crowns both walls and the bridge over the way in, level with the second floor, with raised discs on its frieze.
 * Evidence: interior-images.md #8 and #83 at native size, the north wall with the bridge and the south wall; P3 for the shelf. Sizes in ./stair-dims.ts.
 * The north wall is drawn on a frame of its own, x to the east from the room's middle, y over the second floor and z out into the stair; the south is its
 * mirror image.
 */
import * as THREE from 'three';

import type { MeshBuilder} from '../lib/index.js';
import { ProfilePen, type V2, type V3 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { CROSS_HALL_FRONT_Z, CRYPT, MAIN, SECOND, STAIR_FOOT_Z, STAIR_GOING, STAIR_MID_BACK_Z, STAIR_MID_FRONT_Z, STAIR_RISERS, STAIR_TOP_Z } from './dims.js';
import { arc, CLEAN, dust, Painted, plate, rectPlan, risen } from './hall-build.js';
import { at } from './shapes.js';
import { DISC, FOOT, HALF_LENGTH, LOW_ARCH, MID_Z, RISE, SHELF, TABLET, TABLETS, WALL, WAY_IN } from './stair-dims.js';

const NORTH = at(WALL.face, SECOND, MID_Z, -Math.PI / 2);
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);
/** The two side walls' frames; the south one's mirrors, so a builder must turn its triangles over (`Painted.turned` and `MeshBuilder.transform` do). */
export const SIDE_WALLS: readonly THREE.Matrix4[] = [NORTH, MIRROR.clone().multiply(NORTH)];

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const [X, Y] = [V(1, 0, 0), V(0, 1, 0)];

/** How high the steps stand over the second floor at `x` east of the middle. */
export function stepsAt(x: number): number {
  const z = MID_Z + x;
  if (z > STAIR_FOOT_Z) return FOOT;
  if (z > STAIR_MID_FRONT_Z) return FOOT + (Math.floor((STAIR_FOOT_Z - z) / STAIR_GOING) + 1) * RISE;
  if (z > STAIR_MID_BACK_Z) return FOOT + STAIR_RISERS.lower * RISE;
  return Math.min(0, FOOT + (STAIR_RISERS.lower + Math.floor((STAIR_MID_BACK_Z - z) / STAIR_GOING) + 1) * RISE);
}

// --- The ashlar -------------------------------------------------------------------------------------------------------------------------------------------
/** Heights of a tall course and a low one, the sunk joint's width, and the pitch of the narrow upright stones in the tall courses. */
export const COURSE = { tall: 0.42, low: 0.185, joint: 0.045, pitch: 1.7325, narrow: 0.41 } as const;
/** Joint lines from the shelf down to the floor. */
const LINES: readonly number[] = (() => {
  const out: number[] = [SHELF.foot];
  for (let k = 0; (out.at(-1) ?? 0) > FOOT + 0.1; k++) out.push(Math.max(FOOT, (out.at(-1) ?? 0) - (k % 2 === 0 ? COURSE.tall : COURSE.low)));
  return out;
})();
export const ARCH_X = LOW_ARCH.z - MID_Z;
/** Where the stones meet the arch's moulded ring, a finger's breadth behind its edge. */
const RIM = LOW_ARCH.ring - 0.01;
/** The fan: joints from the ring up to the shelf, as angles from upright, and the angles at which the courses' joint lines turn down to the ring. */
const FAN = [0.105, 0.194, 0.42, 0.51] as const;
const BENDS = [FAN[3], 0.785, 0.859, 1.08, 1.16, 1.38, 1.475] as const;

/** The rusticated stones, browner and darker than the order over them and each a little apart from its neighbours: P3 shows them at a quarter of the columns' brightness. */
const tone = (k: number): THREE.Color => dust(0.68 + 0.11 * (((Math.imul(k + 11, 2654435761) >>> 16) & 255) / 255)).multiply(BROWN);
const BROWN = new THREE.Color(1.03, 0.99, 0.93);

/** An outline moved in by `d`, its corners mitred; counter-clockwise. */
function inset(points: readonly V2[], d: number): V2[] {
  const run = points.filter(([x, y], i) => { const [u, v] = points.at(i - 1) ?? [x, y]; return Math.hypot(u - x, v - y) > 1e-4; });
  return run.map(([x, y], i): V2 => {
    const [a, b] = run.at(i - 1) ?? [x, y];
    const [p, q] = run[(i + 1) % run.length] ?? [x, y];
    const [l0, l1] = [Math.hypot(x - a, y - b), Math.hypot(p - x, q - y)];
    // The way in lies to the left of each edge.
    const [n0, n1] = [[-(y - b) / l0, (x - a) / l0], [-(q - y) / l1, (p - x) / l1]] as const;
    const k = d / Math.max(0.25, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [x + (n0[0] + n1[0]) * k, y + (n0[1] + n1[1]) * k];
  });
}

/** One stone standing out of the wall behind its joints; it has no back. */
function stone(p: Painted, outline: readonly V2[], k: number): void {
  const shape = inset(outline, COURSE.joint / 2);
  p.paint(tone(k), (b) => { b.planar(shape, [], V(0, 0, 0), X, Y); });
  p.paint(dust(0.44), (b) => {
    shape.forEach(([x, y], i) => {
      const [u, v] = shape[(i + 1) % shape.length] ?? [x, y];
      b.polygon([V(x, y, 0), V(x, y, -WALL.joint), V(u, v, -WALL.joint), V(u, v, 0)]);
    });
  });
}

/** The point of the ring's edge, and of a joint line, at an angle from upright on the arch's east side (`s` 1) or west side (−1). */
const onRim = (s: number, t: number): V2 => [ARCH_X + s * RIM * Math.sin(t), LOW_ARCH.spring + RIM * Math.cos(t)];
const onLine = (s: number, t: number, y: number): V2 => [ARCH_X + s * (y - LOW_ARCH.spring) * Math.tan(t), y];
const curve = (s: number, from: number, to: number): V2[] => {
  const n = Math.max(1, Math.round(Math.abs(to - from) / 0.12));
  return Array.from({ length: n - 1 }, (_, i) => onRim(s, from + ((to - from) * (i + 1)) / n));
};
const facing = (s: number, points: readonly V2[]): V2[] => (s > 0 ? [...points] : [...points].reverse());

/** The upright joints of course `j` along the wall, from its middle. */
function joints(j: number): number[] {
  const tall = j % 2 === 0;
  const [step, from] = tall ? [COURSE.pitch, j % 4 === 0 ? 0 : COURSE.pitch / 2] : [COURSE.pitch / 2, 0];
  const out: number[] = [];
  for (let k = -9; k <= 9; k++) {
    const x = from + (tall ? k : k * 2) * step;
    out.push(...(tall ? [x - COURSE.narrow / 2, x + COURSE.narrow / 2] : [x, x + step]));
  }
  return out.filter((x) => Math.abs(x) < HALF_LENGTH - 0.1);
}

type Gap = readonly [x0: number, x1: number];
/** The places in course `j` that a wall's tablets fill (./stair-tablets.ts). */
const gaps = (places: readonly (readonly [number, number])[], j: number): Gap[] => places
  .filter(([, head]) => (LINES[j] ?? 0) < head + 0.01 && (LINES[j] ?? 0) > head - TABLET.height + 0.01)
  .map(([x]): Gap => [x - TABLET.width / 2, x + TABLET.width / 2]);

/** Every stone of a wall that shows over the steps, round its tablets. */
function ashlar(p: Painted, places: readonly (readonly [number, number])[]): void {
  let k = 0;
  for (let j = 0; j + 1 < LINES.length; j++) {
    const [top, foot] = [LINES[j] ?? 0, LINES[j + 1] ?? 0];
    const filled = gaps(places, j);
    // The stones beside a tablet end at its edges, and none is left a sliver.
    const cuts = [...joints(j).filter((x) => filled.every(([x0, x1]) => x < x0 - 0.15 || x > x1 + 0.15)), ...filled.flat()].sort((a, b) => a - b);
    const [bend, next] = [BENDS[j], BENDS[j + 1] ?? Math.PI / 2];
    // Under the ring's foot the stones run on to the jamb's corner.
    const edge = top < LOW_ARCH.impost + 0.05 ? LOW_ARCH.half : RIM;
    /** How far the course keeps off the arch's middle before its first upright joint. */
    const clear = bend === undefined ? RIM : Math.max(onLine(1, bend, top)[0], onLine(1, next, foot)[0]) - ARCH_X;
    for (const s of [-1, 1]) {
      const own = cuts.filter((x) => s * (x - ARCH_X) > clear + 0.22);
      const ordered = s > 0 ? own : [...own].reverse();
      const first = ordered[0] ?? s * HALF_LENGTH;
      // The stone beside the arch: its joints run down to the ring.
      const beside: V2[] = bend === undefined
        ? [[ARCH_X + s * edge, foot], [first, foot], [first, top], [ARCH_X + s * edge, top]]
        : next < Math.PI / 2
          ? [onRim(s, next), onLine(s, next, foot), [first, foot], [first, top], onLine(s, bend, top), onRim(s, bend), ...curve(s, bend, next)]
          : [[ARCH_X + s * RIM, foot], [first, foot], [first, top], onLine(s, bend, top), onRim(s, bend), ...curve(s, bend, Math.PI / 2), [ARCH_X + s * RIM, LOW_ARCH.spring]];
      stone(p, facing(s, beside), k++);
      const stops = [...ordered, s * HALF_LENGTH];
      stops.slice(1).forEach((x, i) => {
        const [x0, x1] = [stops[i] ?? x, x].sort((a, c) => a - c) as [number, number];
        k++;
        const tablet = filled.some((gap) => (x0 + x1) / 2 > gap[0] && (x0 + x1) / 2 < gap[1]);
        // The steps climb westward, so what shows of a stone shows at its east end.
        if (!tablet && x1 - x0 > 0.02 && top > stepsAt(x1 - 0.01)) stone(p, [[x0, foot], [x1, foot], [x1, top], [x0, top]], k);
      });
    }
  }
  const y = SHELF.foot;
  const angles = [...[...FAN].reverse().map((t) => -t), ...FAN];
  for (let i = 0; i + 1 < angles.length; i++) {
    const [a, c] = [angles[i] ?? 0, angles[i + 1] ?? 0];
    stone(p, [onRim(1, a), ...curve(1, a, c), onRim(1, c), onLine(1, c, y), onLine(1, a, y)], 900 + i);
  }
}

// --- The arch at the foot of the stair ----------------------------------------------------------------------------------------------------------------------
/** The moulded ring from its opening out: a bead, a sunk band, a fillet and a bold roll at the edge. */
const RING: readonly V2[] = [
  [0.4, -0.04], [0.4, 0.035], [0.385, 0.065], [0.35, 0.085], [0.31, 0.08], [0.285, 0.055], [0.275, 0.03], [0.245, 0.035], [0.235, 0.018], [0.09, 0.014], [0.08, 0.03], [0.04, 0.034], [0.012, 0.022], [0, -0.005], [0, -0.04],
];
/** A path round the opening, up its east side, over and down the west, on which a profile's d runs out into the wall. */
const round = (half: number, foot: number, steps: number): V3[] => [
  [ARCH_X + half, foot, 0], ...arc(ARCH_X, LOW_ARCH.spring, half, half, 0, Math.PI, steps).map(([x, y]): V3 => [x, y, 0]), [ARCH_X - half, foot, 0],
];
/** Behind the arch, which goes through no more than the wall's outer skin, the passage has a flat ceiling at `HEAD`; the back of the wall. */
const [SKIN, HEAD, DEEP] = [0.2, -1.62, WALL.face - WALL.back];
/** The panel sunk in each of the passage's walls: its middle from the wall's face, half its width, its sill, its springing and its depth. */
const PANEL = { x: -0.6, half: 0.4, sill: -3.16, spring: -2.6, deep: 0.04 } as const;
const IMPOST: readonly V2[] = [
  [-0.05, 0], [-0.05, -0.44], [0, -0.44], [0.025, -0.42], [0.025, -0.3], [0.045, -0.29], [0.045, -0.19], [0.06, -0.17], [0.085, -0.12], [0.1, -0.1], [0.1, -0.03], [0.115, -0.02], [0.115, 0],
];

function lowArch(p: Painted): void {
  const { half, impost } = LOW_ARCH;
  p.paint(CLEAN, (b) => { sweepInto(b, { points: RING, closed: true }, round(half, impost, 18), { up: [0, 0, 1] }); });
  p.paint(CLEAN, (b) => {
    for (const s of [-1, 1]) {
      // The impost on which the ring stands runs from the passage round the jamb's corner and ends a little beyond the ring.
      const run: V3[] = [[ARCH_X + s * half, impost, WALL.face - WALL.back - 0.01], [ARCH_X + s * half, impost, 0], [ARCH_X + s * (LOW_ARCH.ring + 0.14), impost, 0]];
      // Out from the stone: to the right of the way run.
      sweepInto(b, { points: IMPOST, closed: true }, s > 0 ? run : run.reverse());
      // The passage's walls face it with stone in which a round-headed panel is sunk, over the impost.
      const mark = b.vertexCount;
      const { x, half: w, sill, spring: up } = PANEL;
      const hole: V2[] = [[x - w, sill], [x + w, sill], ...arc(x, up, w, w, 0, Math.PI, 12)];
      plate(b, [[DEEP, FOOT - 0.02], [-SKIN + 0.003, FOOT - 0.02], [-SKIN + 0.003, HEAD + 0.02], [DEEP, HEAD + 0.02]], [hole], 0, PANEL.deep + 0.004, false);
      b.transform(mark, at(ARCH_X + s * (half + PANEL.deep), 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2).multiply(new THREE.Matrix4().makeScale(s > 0 ? 1 : -1, 1, 1)));
    }
  });
}

/**
 * Underside of the landing and upper flight, west to east in Z and Y. The high vault in 303 ends at its screen (Z −56.30).
 * The slope clears the half dome beyond it before the flat soffit over the brick crypt. The thicknesses are estimates.
 */
const SOFFIT = [
  [CROSS_HALL_FRONT_Z, SECOND - 0.45], [-56.3, SECOND - 0.58], [-53.96, SECOND - 1.77],
  [-53.96, CRYPT.roof], [CRYPT.east, CRYPT.roof],
] as const;

/** The wall behind the joints from the main floor to the shelf and back to the galleries beside the stair: in front with the arch cut out, behind it with the flat-headed passage. */
function body(b: MeshBuilder): void {
  const { half, spring } = LOW_ARCH;
  const [west, east, foot, top] = [CROSS_HALL_FRONT_Z - MID_Z, HALF_LENGTH + 0.3, FOOT - 0.02, SHELF.foot + 0.02];
  // Above the spring of 303's barrel a strip of wall still carries the shelf. Beside the crypt, galleries.ts builds the jambs.
  const [a, c, y] = [CRYPT.west - MID_Z, CRYPT.east - MID_Z, CRYPT.roof - SECOND];
  const beam = top - 0.35;
  const cut = (inner: readonly V2[]): V2[] => [[west, beam], [a, beam], [a, y], [c, y], [c, foot], ...inner, [east, foot], [east, top], [west, top]];
  plate(b, cut([[ARCH_X - half, foot], ...arc(ARCH_X, spring, half, half, Math.PI, 0, 18), [ARCH_X + half, foot]]), [], -SKIN, -WALL.joint);
  const w = half + PANEL.deep;
  plate(b, cut([[ARCH_X - w, foot], [ARCH_X - w, HEAD], [ARCH_X + w, HEAD], [ARCH_X + w, foot]]), [], DEEP, -SKIN + 0.004);
}

// --- The shelf ------------------------------------------------------------------------------------------------------------------------------------------------
const OUT = WALL.face - WALL.shelf;
/** From its foot up as (projection from the ashlar's face, height over the second floor): a band, the frieze, a bed moulding, a corona and its cap. */
const shelfProfile = new ProfilePen(WALL.face - WALL.back, SHELF.foot)
  .to(0.035, SHELF.foot).to(0.035, SHELF.frieze - 0.05).to(0.055, SHELF.frieze - 0.045).half(0, 0.03, 0.012, 3).to(0.03, SHELF.frieze - 0.01).to(0, SHELF.frieze)
  .to(0, SHELF.bed).to(0.02, SHELF.bed).to(0.02, SHELF.bed + 0.03).cyma(0.1, 0.15, 'reversa', 5).to(0.135, SHELF.corona - 0.015).to(0.135, SHELF.corona)
  .to(0.21, SHELF.corona).to(0.21, SHELF.cap).to(0.225, SHELF.cap).to(0.225, SHELF.cap + 0.02).cyma(0.06, 0.07, 'recta', 4).to(OUT, -0.028).to(OUT, -0.008).to(OUT - 0.012, 0)
  .to(WALL.face - WALL.back, 0)
  .close();

/** A raised disc, slightly domed, on the plane z = 0. */
function disc(b: MeshBuilder, x: number, y: number): void {
  const [r, out, n] = [DISC.r, 0.038, 14];
  const ring = (s: number, z: number, nr: number, nz: number): number[] => Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2;
    return b.vertex(x + r * s * Math.cos(a), y + r * s * Math.sin(a), z, nr * Math.cos(a), nr * Math.sin(a), nz);
  });
  const [foot, rim, face] = [ring(1, -0.01, 1, 0), ring(1, out, 1, 0), ring(1, out, 0.28, 1)];
  const middle = b.vertex(x, y, out + 0.018, 0, 0, 1);
  for (let k = 0; k < n; k++) {
    const m = (k + 1) % n;
    b.quad(foot[k] ?? 0, foot[m] ?? 0, rim[m] ?? 0, rim[k] ?? 0);
    b.triangle(face[k] ?? 0, face[m] ?? 0, middle);
  }
}

/** The shelf along the north wall, over the way in and back along the south wall, in the world's frame. */
function shelf(p: Painted): void {
  const [x, y, east, west] = [WALL.face, SECOND, MID_Z + HALF_LENGTH, STAIR_TOP_Z];
  p.paint(CLEAN, (b) => { sweepInto(b, shelfProfile, [[x, y, west], [x, y, east], [-x, y, east], [-x, y, west]]); });
  p.paint(dust(0.97), (b) => {
    for (const m of SIDE_WALLS) {
      const mark = b.vertexCount;
      for (let k = 1; k > -15; k--) disc(b, ARCH_X + 0.07 + k * DISC.pitch, DISC.y);
      b.transform(mark, m);
    }
    const mark = b.vertexCount;
    for (const k of [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]) disc(b, k * DISC.pitch * 0.985, DISC.y);
    b.transform(mark, at(0, SECOND, east, Math.PI));
  });
}

/** The side walls and the shelf in one piece (`stair.carved`). */
export function sideWalls(): THREE.BufferGeometry {
  const p = new Painted();
  for (const [side, m] of SIDE_WALLS.entries()) {
    p.turned(m, () => {
      p.paint(dust(0.46), body);
      ashlar(p, [...TABLETS.both, ...(side === 0 ? TABLETS.north : TABLETS.south)]);
      lowArch(p);
    });
  }
  shelf(p);
  wayIn(p);
  return p.build();
}

/** The pilasters either side of the way in from the hall, under the bridge, with a capital's bands and a bracket in each upper corner. */
const POST: readonly V2[] = [
  [0.07, FOOT - 0.02], [0.07, FOOT + 0.26], [0.055, FOOT + 0.3], [0.03, FOOT + 0.33], [0.03, FOOT + 0.36], [0, FOOT + 0.38], [0, -1.6], [0.022, -1.59], [0.022, -1.56], [0, -1.55],
  [0, -1.42], [0.03, -1.41], [0.03, -1.36], [0.055, -1.31], [0.075, -1.25], [0.075, -1.19], [0.09, -1.18], [0.09, SHELF.foot + 0.01],
];
function wayIn(p: Painted): void {
  const east = MID_Z + HALF_LENGTH;
  p.paint(CLEAN, (b) => {
    for (const s of [-1, 1]) {
      // From inside the side wall round the pilaster's face and through the wall into the hall's own.
      const [x0, x1] = [s * (WALL.face + 0.05), s * WAY_IN.half].sort((u, v) => u - v) as [number, number];
      risen(b, rectPlan(x0, east, x1, east + 0.52), POST.map(([d, y]): V2 => [d, y + SECOND]));
    }
  });
}

// --- The steps --------------------------------------------------------------------------------------------------------------------------------------------------
const STEP = { stone: new THREE.Color('#6f6c67'), riser: new THREE.Color('#6b675f'), strip: new THREE.Color('#7f7a71'), floor: new THREE.Color('#b9b2a2') } as const;
/** The worn strip along each tread's edge: how far its front lies behind the edge, and its width. */
const STRIP = { from: 0.035, width: 0.045 } as const;

/** Both flights, the landing and the floor at the head as far as the cross hall, one solid over the crypt. */
export function steps(): THREE.BufferGeometry {
  const p = new Painted();
  const w = WALL.face + WALL.joint + 0.01;
  const level = (y: number, front: number, back: number, colour: THREE.Color): void => {
    p.paint(colour, (b) => { b.polygon([V(-w, y, front), V(w, y, front), V(w, y, back), V(-w, y, back)]); });
  };
  const tread = (y: number, front: number, back: number): void => {
    const [a, c] = [front - STRIP.from, front - STRIP.from - STRIP.width];
    level(y, front, a, STEP.stone);
    level(y, a, c, STEP.strip);
    level(y, c, back, STEP.stone);
  };
  const riser = (z: number, y: number): void => { p.paint(STEP.riser, (b) => { b.polygon([V(-w, y - RISE, z), V(w, y - RISE, z), V(w, y, z), V(-w, y, z)]); }); };
  let y: number = MAIN;
  for (const [z0, n, end] of [[STAIR_FOOT_Z, STAIR_RISERS.lower, STAIR_MID_BACK_Z], [STAIR_MID_BACK_Z, STAIR_RISERS.upper, CROSS_HALL_FRONT_Z]] as const) {
    for (let k = 0; k < n; k++) {
      const z = z0 - k * STAIR_GOING;
      y += RISE;
      riser(z, y);
      if (k < n - 1) tread(y, z, z - STAIR_GOING);
      else {
        level(y, z, z - STRIP.from, STEP.stone);
        level(y, z - STRIP.from, z - STRIP.from - STRIP.width, STEP.strip);
        level(y, z - STRIP.from - STRIP.width, end, end === STAIR_MID_BACK_Z ? STEP.stone : STEP.floor);
      }
    }
  }
  p.paint(STEP.stone, (b) => {
    const [end, h] = SOFFIT[0];
    b.polygon([V(w, h, end), V(-w, h, end), V(-w, SECOND, end), V(w, SECOND, end)]);
    const underside: readonly V2[] = [...SOFFIT, [CRYPT.east, MAIN], [STAIR_FOOT_Z, MAIN]];
    underside.slice(1).forEach(([z, h], i) => {
      const [z0, h0] = underside[i] ?? [z, h];
      b.polygon([V(-w, h0, z0), V(w, h0, z0), V(w, h, z), V(-w, h, z)]);
    });
  });
  return p.build();
}
