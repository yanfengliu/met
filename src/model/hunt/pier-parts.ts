/**
 * The dressed stone between and under the paired columns: the pedestals the visitor passes on the landing, the round-headed niches with their arches and
 * impost bands, and the string courses, tablet and framed panel over them; the wall's banded ends beyond the outer pairs; then the bands and frames of the
 * lower flanks.
 * Schneider 2019 (exterior-images.md #1) shows a pedestal's base course 6.94 m wide and 0.33 m high, a dark gap and thin roll, then a slope up to a die
 * of two courses and the course the columns' plinths stand on. At the plane of the wall the niches are 1.6 m wide with their floor at
 * Y 6.05 and crown at 10.07, an impost band at 8.72 to 9.17 that runs on round the curve; a thin moulding at 12.1, an eared tablet, a string course at 13.05
 * to 13.27, a panel in a frame from 13.5 to 16.35 and a small roll at 16.75. The niches stay empty (docs/research/exterior.md, H13).
 */
import * as THREE from 'three';

import { cached } from '../lib/cache.js';
import { ProfilePen, type V3 } from '../lib/index.js';
import { against } from '../lib/shown.js';
import { sweepInto } from '../lib/sweep.js';
import { archPath, CarvedBuilder, studInto } from './carve.js';
import {
  ARCHITRAVE_TOP_Y,
  CORNICE_TOP_Y,
  EXT_ARCHITRAVE_H,
  EXT_FACE_Z,
  EXT_NORTH_X,
  EXT_ORDER_BOTTOM_Y,
  EXT_SOUTH_X,
  LANDING,
  NICHE,
  PAVILION_HALF,
  PEDESTAL_DIE_FRONT_Z,
  PEDESTAL_DIE_W,
  PEDESTAL_TOP_Y,
  PILASTER_P,
  PILASTER_W,
  WALL_END_BAND,
  WALL_END_W,
} from './dims.js';
import { sweepSooted } from './hollow.js';
import { carvedGridInto, stemInto, STRANDS, voluteInto, type Vec2 } from './relief.js';

const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** The way round three sides of a block from its back on the wall: `half` wide each side, standing out to `front`. */
const round = (half: number, front: number, y = 0): V3[] => [[-half, y, 0], [-half, y, front], [half, y, front], [half, y, 0]];

/** For a moulding let into what it runs along, with its ends against something: neither shows. Its profile ends where its back starts. */
const LET_IN = { caps: false, omit: [-1] } as const;

/**
 * One pedestal under a pair of columns: a plinth 0.33 m high, over it a black gap, a thin roll and a slope that rises to the die, all of it washed pale by
 * the rain, a die of two courses, and the course the columns' own plinths stand on, flush with it (Schneider 2019 at full size). Origin on the landing at the
 * middle of its back, on the wall's face.
 */
export function pedestal(): THREE.BufferGeometry {
  return cached('hunt-pedestal', {}, () => {
    const b = new CarvedBuilder();
    const [half, front, top] = [PEDESTAL_DIE_W / 2, PEDESTAL_DIE_FRONT_Z, PEDESTAL_TOP_Y - LANDING];
    const base = new ProfilePen(-0.06, 0).to(0.32, 0).to(0.32, 0.31).to(0.305, 0.325).to(0.17, 0.325).to(0.17, 0.375).to(0.26, 0.375).half(0, 0.08, 0.04, 4).to(0.255, 0.465)
      .to(0.12, 0.5).quarter(-0.09, 0.07, false, 3).to(0, 0.6).to(-0.06, 0.6).close();
    b.joints = 'upright';
    b.soot = (_x, y) => (y < 0.3 ? 0.14 : 0.03);
    // Its roll and hollow are shaded round. Every moulding's back is in the block it goes round, and its ends on the wall.
    sweepSooted(b, base, round(half, front), { profileCreaseDeg: 50, line: 0.02, spare: 0.14, ...LET_IN });
    b.joints = 'all';
    b.soot = 0;
    b.box([-half, 0.02, 0], [half, top, front], ['-z']);
    // On the wall between them the pilasters' plinths join.
    b.soot = 0.12;
    b.box([-0.95, top - 0.02, 0], [0.95, top + PILASTER_W / 6, PILASTER_P + PILASTER_W / 4], ['-z']);
    // The little pedestal before the niche: a plinth, a die and a moulded cap, 1.15 m in all.
    b.joints = 'none';
    b.box([-0.6, top - 0.02, 0], [0.6, top + 0.09, 1.2], ['-z']);
    b.soot = 0.04;
    b.box([-0.43, top + 0.08, 0], [0.43, top + 0.95, 1.03], ['-z']);
    const foot = new ProfilePen(-0.05, 0).to(0.09, 0).to(0.09, 0.03).to(0.07, 0.032).to(0.07, 0.045).quarter(-0.04, 0.065, false, 3).to(0.03, 0.13).to(-0.05, 0.13).close();
    const cap = new ProfilePen(-0.05, 0).to(0.02, 0).half(0, 0.04, 0.012, 2).to(0.005, 0.042).to(0.005, 0.06).quarter(0.1, 0.07, false, 3).to(0.13, 0.13).to(0.115, 0.132).to(0.115, 0.15).to(0.15, 0.155).to(0.15, 0.24).to(0.1, 0.27).to(-0.05, 0.28).close();
    b.soot = (_x, y) => (y > top + 1.1 ? 0.35 : 0.06);
    sweepSooted(b, foot, round(0.43, 1.03, top + 0.09), LET_IN);
    // The cap stands a centimetre over the die's top.
    sweepSooted(b, cap, round(0.43, 1.03, top + 0.87), { caps: false, wall: 0 });
    b.box([-0.45, top + 0.9, 0], [0.45, top + 1.14, 1.05], ['-z']);
    return b.build();
  });
}

/** The niche's own lining: half a drum under a quarter sphere, 4 cm thick, its front edge hidden behind the arch round it. */
function nicheShell(b: CarvedBuilder): void {
  const [turns, lifts] = [12, 5];
  const r = NICHE.width / 2;
  const spring = NICHE.top - r;
  const thick = 0.04;
  const skin = (radius: number, floor: number): THREE.Vector3[][] => {
    const row = (y: number, q: number, depth: number): THREE.Vector3[] => Array.from({ length: turns + 1 }, (_, i) => {
      const a = (Math.PI * i) / turns;
      return v3(-q * Math.cos(a), y, -depth * q * Math.sin(a));
    });
    const head = Array.from({ length: lifts + 1 }, (_, j) => {
      const a = (Math.PI / 2) * (j / lifts);
      return row(spring + radius * Math.sin(a), radius * Math.cos(a), 1);
    });
    return [row(floor, radius, 0), row(floor, radius, 1), ...head];
  };
  const inner = skin(r, NICHE.sill);
  const outer = skin(r + thick, NICHE.sill - thick);
  const [floor, , ...wall] = inner;
  b.soot = (_x, y) => (y < NICHE.sill + 0.02 ? 0.3 : 0.05);
  b.grid([floor ?? [], inner[1] ?? []], { flat: true });
  b.grid([inner[1] ?? [], ...wall], { flattest: true });
  b.soot = 0.1;
  b.grid([outer[0] ?? [], outer[1] ?? []], { flat: true, flip: true });
  // Of its outside, which is in the wall, only the dome's, which closes it from above.
  b.grid(outer.slice(2), { flip: true });
  // The front edge: down the left side, along the floor's lip, up the right side.
  const left = (rows: THREE.Vector3[][]): THREE.Vector3[] => rows.slice(1).map((row) => row[0] ?? v3(0, 0, 0));
  const right = (rows: THREE.Vector3[][]): THREE.Vector3[] => rows.slice(1).map((row) => row.at(-1) ?? v3(0, 0, 0));
  b.grid([left(outer).reverse(), left(inner).reverse()], { flat: true });
  b.grid([outer[0] ?? [], inner[0] ?? []], { flat: true });
  b.grid([right(outer), right(inner)], { flat: true });
}

/** A flat moulded border round a rectangle, from its inner edge out: a fillet, a hollow and a raised outer band. */
function frameInto(b: CarvedBuilder, x: number, y0: number, y1: number, width: number, height: number): void {
  const section = new ProfilePen(-0.01, 0).to(width, 0).to(width, height).to(0.62 * width, height).to(0.6 * width, 0.35 * height).to(0.46 * width, 0.3 * height).to(0.44 * width, 0.62 * height).quarter(-0.26 * width, -0.4 * height, false, 2).to(0.05 * width, 0.22 * height).to(0.04 * width, 0.05 * height).to(-0.01, 0.05 * height).close();
  sweepSooted(b, section, [[x, y0, 0], [x, y1, 0], [-x, y1, 0], [-x, y0, 0]], { up: [0, 0, 1], closed: true, omit: [0], floor: 0, reach: 0.15 });
}

/** All the stone on the wall between two columns, from the niche to the roll under the capitals. Origin on the wall's face at grade, midway. */
export function pierDressing(): THREE.BufferGeometry {
  return cached('hunt-pier-dressing', {}, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    nicheShell(b);
    const r = NICHE.width / 2;
    const spring = NICHE.top - r;
    const reach = 1.24;
    // The impost band from pilaster to niche, round the curve and out again.
    const band = new ProfilePen(-0.03, 0).to(0.035, 0).to(0.035, 0.05).to(0.015, 0.055).to(0.015, 0.08).to(0.045, 0.085).to(0.045, 0.19).to(0.03, 0.195).to(0.03, 0.225).to(0.06, 0.23).quarter(0.05, 0.06, true, 2).to(0.095, 0.29).to(0.095, 0.31).to(0.125, 0.315).to(0.125, 0.41).to(0.09, 0.44).to(-0.03, 0.45).close();
    const turns = 12;
    const curve = Array.from({ length: turns + 1 }, (_, i): V3 => [-r * Math.cos((Math.PI * i) / turns), 8.72, -r * Math.sin((Math.PI * i) / turns)]);
    b.soot = (_x, y) => (y > 9.14 ? 0.55 : 0.06);
    sweepSooted(b, band, [[-reach, 8.72, 0], ...curve, [reach, 8.72, 0]], { ...LET_IN, wall: 0, reach: 0.2 });
    // The arch: a flat ring with a raised edge, standing on the band.
    const ring = new ProfilePen(-0.02, 0).to(0.36, 0).to(0.36, 0.085).to(0.32, 0.105).to(0.31, 0.05).to(0.285, 0.04).to(0.28, 0.065).to(0, 0.06).to(-0.02, 0.04).close();
    const mark = b.vertexCount;
    b.soot = (x, y, z) => (Math.hypot(x, Math.max(0, y)) > r + 0.3 && z > 0.07 && y > 0.4 ? 0.3 : 0.05);
    sweepSooted(b, ring, archPath(r, 9.17 - spring, 20), { up: [0, 0, 1], omit: [0], floor: 0, reach: 0.2 });
    b.transform(mark, new THREE.Matrix4().makeTranslation(0, spring, 0));
    // Its key: a bracket that widens upward and curls over into two volutes, a leaf down its face.
    b.soot = 0.08;
    prismInto(b, [[-0.13, NICHE.top - 0.04], [0.13, NICHE.top - 0.04], [0.19, NICHE.top + 0.3], [0.25, NICHE.top + 0.52], [-0.25, NICHE.top + 0.52], [-0.19, NICHE.top + 0.3]], -0.02, 0.15);
    stemInto(b, [v3(0, NICHE.top + 0.42, 0.2), v3(0, NICHE.top + 0.26, 0.19), v3(0, NICHE.top + 0.08, 0.16), v3(0, NICHE.top - 0.02, 0.15)], (k) => [0.08, 0.1, 0.08, 0.05][k] ?? 0.05, STRANDS);
    for (const s of [1, -1] as const) voluteInto(b, s * 0.17, NICHE.top + 0.42, 0.13, 0.12, 0.14, s, { spokes: 8, start: Math.PI / 2 });
    // The moulding at 12.1, the eared tablet and the string course.
    b.joints = 'upright';
    const line = (y: number): V3[] => [[-reach, y, 0], [reach, y, 0]];
    // Each stands out over the wall far enough to draw a dark line under itself.
    b.soot = 0.04;
    sweepSooted(b, new ProfilePen(-0.02, -0.02).to(0.02, -0.02).to(0.02, 0.01).to(0.075, 0.012).to(0.075, 0.05).to(-0.02, 0.08).close(), line(12.06), { omit: [-1], wall: 0, reach: 0.15 });
    b.soot = (_x, y) => (y > 13.24 ? 0.7 : 0.06);
    sweepSooted(b, new ProfilePen(-0.02, 0).to(0.035, 0).to(0.035, 0.045).to(0.02, 0.05).to(0.02, 0.07).quarter(0.07, 0.05, true, 2).to(0.145, 0.122).to(0.145, 0.2).to(0.1, 0.22).to(-0.02, 0.23).close(), line(13.05), { omit: [-1], wall: 0, reach: 0.2 });
    b.joints = 'none';
    b.soot = 0.07;
    b.box([-0.9, 12.4, -0.02], [0.9, 12.85, 0.035], ['-z']);
    for (const s of [-1, 1]) b.box([s * 0.98 - 0.09, 12.5, -0.02], [s * 0.98 + 0.09, 12.75, 0.035], ['-z']);
    // The panel in its frame, then the roll that carries the pilasters' necks across.
    const up = b.vertexCount;
    frameInto(b, 0.86, -1.21, 1.21, 0.2, 0.07);
    b.transform(up, new THREE.Matrix4().makeTranslation(0, 14.93, 0));
    b.box([-0.78, 13.8, -0.02], [0.78, 16.06, 0.06], ['-z']);
    sweepSooted(b, new ProfilePen(-0.02, -0.02).to(0.015, -0.02).to(0.015, 0.005).to(0.03, 0.005).half(0, 0.07, 0.035, 3).to(0.015, 0.078).to(0.015, 0.1).to(-0.02, 0.11).close(), line(16.7), { omit: [-1], wall: 0, reach: 0.15 });
    return b.build();
  });
}

/** A flat outline (counter-clockwise from the front) carried from z0, inside what it stands on, out to z1. */
function prismInto(b: CarvedBuilder, outline: readonly Vec2[], z0: number, z1: number): void {
  const at = (z: number): THREE.Vector3[] => outline.map(([x, y]) => v3(x, y, z));
  const [front, back] = [at(z1), at(z0)];
  b.planar(outline, [], v3(0, 0, z1), v3(1, 0, 0), v3(0, 1, 0));
  b.grid([front, back], { wrapU: true, flat: true, flip: true });
}

/**
 * One end of the pavilion's wall, from the footings (`foot`) to the cornice's top: on its front and its side channels are sunk that stop short of the corner,
 * and the architrave's cap runs on round it. Origin at the corner at grade, the wall toward −X and −Z; its two sides are alike, so turned a quarter
 * it is the other end's.
 */
export function wallEnd(foot: number): THREE.BufferGeometry {
  return cached('hunt-wall-end', { foot }, () => {
    const b = new CarvedBuilder();
    const [w, top] = [WALL_END_W, CORNICE_TOP_Y - 0.01];
    const { pitch, high, deep, margin } = WALL_END_BAND;
    const levels = Array.from({ length: 1 + Math.floor((WALL_END_BAND.top - PEDESTAL_TOP_Y - 0.3) / pitch) }, (_, k) => WALL_END_BAND.top - k * pitch);
    for (const side of [false, true]) {
      // (u, v, w): along the face from its left as seen, up, and into the wall.
      const at = (u: number, v: number, into: number): THREE.Vector3 => (side ? v3(-into, v, -u) : v3(u - w, v, -into));
      const [from, to] = side ? [margin, w - 0.2] : [margin, w - margin];
      const [axis, up] = [side ? v3(0, 0, -1) : v3(1, 0, 0), v3(0, 1, 0)];
      b.planar([[0, foot], [w, foot], [w, top], [0, top]], levels.map((y): Vec2[] => [[from, y], [to, y], [to, y + high], [from, y + high]]), at(0, 0, 0), axis, up);
      for (const y of levels) {
        const loop = (into: number): THREE.Vector3[] => [at(from, y, into), at(to, y, into), at(to, y + high, into), at(from, y + high, into)];
        // Black in the photograph, as the podium's.
        b.soot = 0.8;
        b.grid([loop(0), loop(deep)], { wrapU: true, flat: true });
        b.polygon(loop(deep));
        b.soot = 0;
      }
    }
    const [low, high4] = [foot, top].map((y) => [v3(-w, y, 0), v3(0, y, 0), v3(0, y, -w), v3(-w, y, -w)]) as [THREE.Vector3[], THREE.Vector3[]];
    b.polygon([...low].reverse());
    // Its two inner sides are in the wall.
    b.polygon(high4);
    b.joints = 'upright';
    b.soot = (_x, y) => (y > ARCHITRAVE_TOP_Y - 0.04 ? 0.6 : 0.1);
    const cap = new ProfilePen(-0.03, 0).to(0.03, 0).to(0.03, 0.02).to(0.015, 0.022).to(0.015, 0.045).quarter(0.13, 0.065, true, 2).to(0.17, 0.112).to(0.17, 0.135).to(0.24, 0.14).to(0.24, 0.22).to(0.2, 0.24).to(-0.03, 0.25).close();
    sweepSooted(b, cap, [[-w, ARCHITRAVE_TOP_Y - 0.24, 0], [0, ARCHITRAVE_TOP_Y - 0.24, 0], [0, ARCHITRAVE_TOP_Y - 0.24, -w]], { ...LET_IN, wall: 0, reach: 0.2 });
    return b.build();
  });
}

/** An S-shaped bracket seen from its side, as (out from the wall, down from its top): a scroll under the cornice, a hollow, and a small scroll at its foot. */
const BRACKET: readonly Vec2[] = [[0.34, 0], [0.37, 0.09], [0.34, 0.2], [0.25, 0.32], [0.17, 0.5], [0.13, 0.75], [0.13, 0.95], [0.17, 1.05], [0.16, 1.16], [0.09, 1.22]];

/**
 * The stone round one of the flanks' tall windows: an architrave, a plain frieze between two long brackets, and a pediment whose sunk field is dark.
 * Origin at the middle of the opening's sill on the wall's face; `width` and `height` are the opening's.
 */
export function flankWindow(width: number, height: number): THREE.BufferGeometry {
  return cached('hunt-flank-window', { width, height }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    const half = width / 2;
    b.soot = (_x, y) => (y > height + 0.4 ? 0.2 : 0.05);
    // Swept with the opening on its left: d runs out from the opening's edge and y out from the wall.
    const trim = new ProfilePen(0, -0.02).to(0.44, -0.02).to(0.44, 0.09).quarter(-0.07, -0.02, false, 2).to(0.14, 0.055).to(0.14, 0.03).to(0, 0.03).close();
    sweepInto(b, trim, [[half, 0, 0], [half, height, 0], [-half, height, 0], [-half, 0, 0]], { up: [0, 0, 1], omit: [0] });
    // The sill's back stands a centimetre over the opening's foot, where it shows from inside.
    b.box([-half - 0.56, -0.2, -0.02], [half + 0.56, 0.01, 0.2]);
    const [foot, w] = [height + 1.17, 1.72];
    for (const s of [-1, 1]) {
      const x = s * (half + 0.72);
      b.soot = (_x, y) => (y < foot - 1.1 ? 0.3 : 0.08);
      b.box([x - 0.15, 0, -0.02], [x + 0.15, foot - 1.2, 0.05], ['-z']);
      const rows = BRACKET.map(([z, down]) => [-0.16, -0.07, 0, 0.07, 0.16].map((dx, k) => v3(x + dx, foot - down, z + (k === 0 || k === 4 ? 0 : k === 2 ? 0.02 : -0.015))));
      const front = [...rows].reverse();
      carvedGridInto(b, front);
      const edge = (k: number): THREE.Vector3[] => front.map((row) => row[k] ?? v3(0, 0, 0));
      const inward = (points: THREE.Vector3[]): THREE.Vector3[] => points.map((p) => p.clone().setZ(-0.02));
      b.grid([edge(4), inward(edge(4))], { flat: true, flip: true });
      b.grid([inward(edge(0)), edge(0)], { flat: true, flip: true });
      const [low, high] = [front[0] ?? [], front.at(-1) ?? []];
      b.grid([inward(low), low], { flat: true });
      b.grid([high, inward(high)], { flat: true });
      studInto(b, v3(x, foot - 1.3, 0.04), v3(1, 0, 0), v3(0, 1, 0), 0.1, 0.13, 0.09, 6, { sink: 0.05 });
    }
    // The pediment: a cornice, two raking ones over it and the sunk field behind them.
    b.soot = (_x, y) => (y > foot + 0.19 ? 0.45 : 0.12);
    const cornice = new ProfilePen(-0.03, 0).to(0.05, 0).quarter(0.1, 0.07, false, 2).to(0.3, 0.08).to(0.3, 0.17).to(0.34, 0.2).to(0.34, 0.23).to(-0.03, 0.25).close();
    sweepInto(b, cornice, [[-w + 0.34, foot, 0], [-w + 0.34, foot, 0.12], [w - 0.34, foot, 0.12], [w - 0.34, foot, 0]], { caps: false });
    const [low, apex] = [foot + 0.24, foot + 1.13];
    b.soot = 0.3;
    prismInto(b, [[-w, low], [w, low], [0, apex - 0.12]], -0.02, 0.08);
    const rake = (t0: number, t1: number, out: number): void => {
      // A band along both slopes, `t0` to `t1` below the outer edge measured upright.
      b.soot = (_x, y, z) => (z > 0.05 && y > 0 ? 0.18 : 0.1);
      const at = (x: number, t: number): Vec2 => [x, low + 0.17 + ((apex - low - 0.17) * (w - Math.abs(x))) / w - t];
      prismInto(b, [at(-w, t1), at(0, t1), at(w, t1), at(w, t0), at(0, t0), at(-w, t0)], -0.02, out);
    };
    rake(0, 0.07, 0.46);
    rake(0.07, 0.17, 0.42);
    rake(0.17, 0.27, 0.22);
    return b.build();
  });
}

/** How far the flanks' women stand from the middle of each flank. */
export const FLANK_WOMAN_X = 3.55;

/**
 * Both flanks' bands and frames over their windows: two string courses, a strip behind each woman, and between the strips a raised panel on a small sill
 * under a double moulding. In world coordinates.
 */
export function flankDressing(): THREE.BufferGeometry {
  return cached('hunt-flank-dressing', {}, () => {
    const b = new CarvedBuilder();
    const under = EXT_ORDER_BOTTOM_Y - EXT_ARCHITRAVE_H;
    const low = new ProfilePen(-0.03, 0).to(0.03, 0).to(0.03, 0.12).to(0.06, 0.14).to(0.06, 0.28).quarter(0.05, 0.07, true, 2).to(0.12, 0.38).to(-0.03, 0.4).close();
    const high = new ProfilePen(-0.03, 0).to(0.05, 0).quarter(0.07, 0.08, false, 2).to(0.24, 0.1).to(0.24, 0.24).to(0.27, 0.26).to(0.27, 0.34).to(0.22, 0.37).to(-0.03, 0.4).close();
    const twoLines = new ProfilePen(-0.03, 0).to(0.03, 0).to(0.04, 0.05).to(0.02, 0.07).to(0.02, 0.12).to(0.05, 0.14).to(0.06, 0.2).to(-0.03, 0.22).close();
    for (const [x0, x1] of [[EXT_SOUTH_X, -PAVILION_HALF], [PAVILION_HALF, EXT_NORTH_X]] as const) {
      const cx = (x0 + x1) / 2;
      const mark = b.vertexCount;
      const line = (y: number): V3[] => [[x0 - cx, y, 0], [x1 - cx, y, 0]];
      b.joints = 'upright';
      b.soot = 0.1;
      sweepInto(b, low, line(12.24), { omit: [-1] });
      b.soot = (_x, y) => (y > 13.28 ? 0.75 : y > 13.02 ? 0.3 : 0.12);
      sweepInto(b, high, line(12.95), { omit: [-1] });
      b.joints = 'none';
      b.soot = 0.06;
      for (const s of [-1, 1]) {
        const x = s * FLANK_WOMAN_X;
        b.box([x - 0.82, 13.3, -0.02], [x + 0.82, under + 0.02, 0.05], ['-z']);
        b.box([x - 0.62, 13.3, 0.05], [x + 0.62, under + 0.02, 0.1], ['-z']);
        b.box([x - 0.5, 13.3, 0], [x + 0.5, 13.72, 0.66], ['-z']);
      }
      const edge = FLANK_WOMAN_X + 0.82;
      for (const [a, c] of [[x0 - cx, -edge], [-edge + 1.64, edge - 1.64], [edge, x1 - cx]] as const) {
        b.soot = 0.05;
        sweepInto(b, twoLines, [[a, 16.08, 0], [c, 16.08, 0]], { omit: [-1] });
        const [l, r] = [a + 0.32, c - 0.32];
        prismInto(b, [[l, 14.13], [r, 14.13], [r, 15.77], [l, 15.77]], -0.02, 0.03);
        prismInto(b, [[l + 0.07, 14.2], [r - 0.07, 14.2], [r - 0.07, 15.7], [l + 0.07, 15.7]], 0.03, 0.1);
        b.soot = 0.2;
        b.box([l - 0.1, 13.9, -0.02], [r + 0.1, 13.98, 0.08], ['-z']);
      }
      b.transform(mark, new THREE.Matrix4().makeTranslation(cx, 0, EXT_FACE_Z));
    }
    // Their inner ends stand on the pavilion.
    return against(b.build(), ['+x', -PAVILION_HALF], ['-x', PAVILION_HALF]);
  });
}
