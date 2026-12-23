/**
 * The wall between the Great Hall and the Grand Staircase as the hall shows it (1900–1902). On the balcony the stair's arch, two orders deep and lined through the
 * wall, stands between two doorways with round pediments, and a second arch like the other bays' (./hall-outer.ts) spans them all round a field of terracotta
 * (interior-images.md #150 and #155). Under the balcony the way in to the stair lies between paired pilasters that carry an entablature across the bay, with a
 * doorway on either side (#156). The storey is taller here than the museum's, so the entablature hangs from the ceiling and the doors keep their height over the floor.
 *
 * One frame serves all of it: x across, y over the balcony's floor, z out of the wall's face into the hall. Sizes that others need are in ./stair-dims.ts.
 */
import * as THREE from 'three';

import type { Kit } from '../../build/types.js';
import { MeshBuilder, type V2, type V3 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { HALL_WEST_WALL_Z, HALL_WEST_Z, SECOND } from './dims.js';
import { faceV } from './hall-arches.js';
import { against, arc, archSweep, blocks, capPlan, lazy, plate, risen } from './hall-build.js';
import { boss, scrollConsole } from './hall-carving.js';
import { ARCH_FACE } from './hall-finish.js';
import { hall } from './hall-materials.js';
import { BASE_PROFILE } from './hall-niche.js';
import { at, box } from './shapes.js';
import { FLOORING, FOOT, HALL_ARCH, HALL_CAP, HALL_DOOR, LINING, SHELL_ARCH, WAY_IN } from './stair-dims.js';

const HERE = at(0, SECOND, HALL_WEST_Z);
const SIDES = [-1, 1] as const;
/** From `a` to `b` off the axis, on the side `s` of it. */
const span = (s: number, a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
/** The wall's back, a hair short of the stair's own end wall (./stair-ends.ts). */
const THROUGH = HALL_WEST_WALL_Z - HALL_WEST_Z + 0.015;

// --- The arches ----------------------------------------------------------------------------------------------------------------------------------------------
/** The second arch: its intrados, its section from the outer edge in, as (out from the intrados, out from the wall), and how far its feet run down to their posts. */
const SECOND_ARCH = {
  r: 6.79, band: 0.42, spring: 3.2, stilt: 0.25, post: 0.385,
  face: [[0.42, 0], [0.42, 0.4], [0.375, 0.41], [0.36, 0.395], [0.29, 0.35], [0.28, 0.34], [0.09, 0.335], [0.08, 0.35], [0.02, 0.35], [0, 0.335], [0, 0]] as readonly V2[],
} as const;
const SECOND_POST: readonly V2[] = [[0.03, -0.01], [0.03, 0.3], [0.015, 0.32], [0, 0.325], [0, 2.56], [0.045, 2.6], [0.045, SECOND_ARCH.spring - SECOND_ARCH.stilt]];

/** The stair's arch, its outer order: two fasciae, a carved strip and a rim that stands half a metre out from the wall. */
const OUTER = {
  r: 2.93, band: 1.11, stones: 15,
  face: [
    [1.11, 0], [1.11, 0.55], [1.06, 0.55], [1.055, 0.53], [1.02, 0.468], [0.97, 0.465], [0.885, 0.41], [0.875, 0.385], [0.7, 0.385], [0.68, 0.36], [0.62, 0.302],
    [0.16, 0.3], [0.15, 0.33], [0.01, 0.33], [0, 0.32], [0, 0],
  ] as readonly V2[],
} as const;
/** The pilasters it stands on: their edges, their face, and a course of their shaft. */
const PILASTER = { x: [2.87, 4.04], z: 0.33, course: 0.537 } as const;
const CAP: readonly V2[] = [
  [0, 1.93], [0.03, 1.94], [0.035, 1.965], [0.02, 1.985], [0, 1.99], [0, 2.11], [0.02, 2.12], [0.02, 2.29], [0.045, 2.31], [0.07, 2.36], [0.07, 2.445], [0.165, 2.45], [0.165, 2.6],
  [0.18, 2.61], [0.215, 2.64], [0.25, 2.71], [HALL_CAP.out, 2.73], [HALL_CAP.out, 2.9], [0.25, HALL_CAP.top],
];
const foot = (share: number, y = 0): V2[] => BASE_PROFILE.map(([d, h]): V2 => [d * share, h + y]);

/** The carving of `face` lies between `from` and `to`: as ./hall-finish.ts reads it, clear of its row of beads, with `crowd` times as many eggs as the stones ask for. */
const carving = (from: number, to: number, band: number): ((d: number) => number) =>
  faceV([[0, ARCH_FACE.bead + 0.05], [from - 0.01, ARCH_FACE.plainTo - 0.005], [from, ARCH_FACE.carved[0]], [to, ARCH_FACE.carved[1]], [band, ARCH_FACE.carved[1] + 0.1]]);

/** The inner order and the lining of the opening in one, closed: its corners as (radius, height of the centre, z), from the front's outer edge round by the intrados. */
const LINED: readonly (readonly [r: number, centre: number, z: number])[] = [
  [OUTER.r, HALL_ARCH.spring, 0.15], [HALL_ARCH.half, HALL_ARCH.spring, 0.15], [HALL_ARCH.half - 0.025, SHELL_ARCH.spring + 0.1, THROUGH],
  [SHELL_ARCH.half - 0.005, SHELL_ARCH.spring, THROUGH], [SHELL_ARCH.half - 0.005, SHELL_ARCH.spring, 0.002], [OUTER.r, HALL_ARCH.spring, 0.002],
];

/** The two arches with all they stand on (`hall.arch`): `u` counts their stones, on a jamb and a shaft as on the arch above it. */
const arches = lazy(() => {
  const b = new MeshBuilder();
  const { r, band, face, spring, stilt, post } = SECOND_ARCH;
  archSweep(b, { points: face, closed: false }, { inner: [r, r], outer: [r + band, r + band] }, band, 32, { stilt, v: carving(0.29, 0.36, band) });
  b.transform(0, at(0, spring, 0));
  const second = b.vertexCount;
  archSweep(b, { points: OUTER.face, closed: false }, { inner: [OUTER.r, OUTER.r], outer: [OUTER.r + OUTER.band, OUTER.r + OUTER.band] }, OUTER.band, 30, { stones: OUTER.stones, v: carving(0.885, 0.97, OUTER.band) });
  b.transform(second, at(0, HALL_ARCH.spring, 0));

  // The lining, over both jambs and round the arch. A jamb's flange stops at the pilaster beside it; where it widens to the arch's the pilaster's cap covers it.
  const lined = b.vertexCount;
  const { stones } = OUTER;
  const turns = 30;
  const course = 0.53;
  const jamb = (s: -1 | 1, y: number): { u: number; points: THREE.Vector3[] } => ({
    u: s > 0 ? (y - HALL_ARCH.spring) / course : stones + (HALL_ARCH.spring - y) / course,
    points: LINED.map(([half, , z]) => new THREE.Vector3(s * (half === OUTER.r ? PILASTER.x[0] : half), y, z)),
  });
  const round = Array.from({ length: turns + 1 }, (_, k) => {
    const t = (k / turns) * Math.PI;
    return { u: (k / turns) * stones, points: LINED.map(([radius, centre, z]) => new THREE.Vector3(radius * Math.cos(t), centre + radius * Math.sin(t), z)) };
  });
  const under = HALL_ARCH.spring - course;
  const stations = [jamb(1, -0.01), jamb(1, under), ...round, jamb(-1, under), jamb(-1, -0.01)];
  LINED.forEach((_, i) => {
    const j = (i + 1) % LINED.length;
    b.grid(stations.map(({ points }) => [points[i] ?? new THREE.Vector3(), points[j] ?? new THREE.Vector3()]), { flip: true });
  });
  const shafts = b.vertexCount;
  const { x, z } = PILASTER;
  for (const s of SIDES) {
    const [x0, x1] = span(s, ...x);
    against(b, x0, x1, z, [...foot(0.8, -0.01), ...CAP]);
  }
  const plain = b.vertexCount;
  for (const s of SIDES) {
    const [x0, x1] = span(s, ...x);
    const [near, far] = s > 0 ? [0.16, 0] : [0, 0.16];
    blocks(b, [[x0, near], [x0, z], [x1, z], [x1, far]], false, 0.085, 0.052, 0.06, 0.12, 2.375, 2.45);
    const [p, q] = span(s, r, r + band - 0.015);
    against(b, p, q, post, SECOND_POST);
    capPlan(b, LINED.map(([half, , depth]): V2 => [s * (half === OUTER.r ? x[0] : half), depth]), -0.01, false);
  }

  const g = b.build();
  const uv = g.getAttribute('uv');
  const place = g.getAttribute('position');
  for (let k = 0; k < uv.count; k++) {
    if (k >= plain) uv.setXY(k, 0.5, 0.7);
    // Joints on the shafts alone, level with the cap's foot and the base's head.
    else if (k >= shafts) uv.setXY(k, (Math.min(1.92, Math.max(0.33, place.getY(k))) - 1.93) / PILASTER.course, 0.7);
    else if (k >= lined) uv.setXY(k, stations[Math.floor((k - lined) / 2) % stations.length]?.u ?? 0, 0.7);
    // The strips are narrower than the great arches', and so are their eggs.
    else if (uv.getY(k) > ARCH_FACE.plainTo && uv.getY(k) < ARCH_FACE.carved[1] + 0.001) uv.setX(k, uv.getX(k) * (k < second ? 1.8 : 34 / stones));
  }
  return g;
});

/** Terracotta between the two arches, over the doors' cornices (`hall.terracottaDark`). */
const terracotta = lazy(() => {
  const b = new MeshBuilder();
  const line = 3.5;
  const curve = (r: number, spring: number, steps: number): V2[] => { const t = Math.asin((line - spring) / r); return arc(0, spring, r, r, t, Math.PI - t, steps); };
  plate(b, [...curve(SECOND_ARCH.r + 0.03, SECOND_ARCH.spring, 32), ...curve(OUTER.r + OUTER.band - 0.04, HALL_ARCH.spring, 24).reverse()], [], 0, 0.03, false);
  return b.build();
});

// --- The doorways --------------------------------------------------------------------------------------------------------------------------------------------
/** A plate of stone `w` by `h` from the origin, `thick` deep on z = 0, with a panel sunk in it: `side` its margins left and right, `over` those above and below it. An upright one needs no back. */
function panelled(b: MeshBuilder, w: number, h: number, thick: number, side: number, over: number, sunk: number, place: THREE.Matrix4, back = false): void {
  const mark = b.vertexCount;
  const [x0, x1, y0, y1] = [side, w - side, over, h - over];
  const field: V2[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  plate(b, [[0, 0], [w, 0], [w, h], [0, h]], [field], 0, thick, back);
  plate(b, field, [], 0, thick - sunk, back);
  b.transform(mark, place);
}

/** The lining of a doorway through the wall, about its own axis, from `sill` to `head` and out to `front`: a tall panel in either jamb and a broad one overhead. */
function reveal(b: MeshBuilder, sill: number, head: number, front: number): void {
  const half = HALL_DOOR.half;
  const deep = front - THROUGH;
  panelled(b, deep, head - sill + LINING, LINING, 0.2, 0.24, 0.02, at(half + LINING, sill, THROUGH, -Math.PI / 2));
  panelled(b, deep, head - sill + LINING, LINING, 0.2, 0.24, 0.02, at(-half - LINING, sill, front, Math.PI / 2));
  panelled(b, 2 * half, deep, LINING, 0.24, 0.2, 0.02, at(-half, head + LINING, THROUGH).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)), true);
}

/** An architrave's section, 1 wide, as (out from the opening, out from the wall): two fasciae between a fillet and an outer moulding. */
const ARCHITRAVE: readonly V2[] = [[1, 0], [1, 0.28], [0.945, 0.31], [0.82, 0.225], [0.775, 0.17], [0.42, 0.155], [0.41, 0.115], [0.085, 0.1], [0.07, 0.14], [0, 0.125], [0, 0]];
function architrave(b: MeshBuilder, sill: number, head: number, wide: number, face: number): void {
  const half = HALL_DOOR.half;
  const path: V3[] = [[half, sill - 0.01, face], [half, head, face], [-half, head, face], [-half, sill - 0.01, face]];
  sweepInto(b, { points: ARCHITRAVE.map(([d, y]): V2 => [d * wide, y * wide]), closed: true }, path, { up: [0, 0, 1] });
}

/** What stands on the architrave of a doorway on the balcony, heights over its floor: a cornice strip, a block with a sunk panel between brackets, a cornice and a round pediment. */
const HEAD = { strip: [3.35, 3.54], block: [3.53, 3.88], half: 0.925, cornice: 4.07, end: 1.2 } as const;
/** The pediment's band: its circle's centre and its two edges. */
const PEDIMENT = { centre: 3.36, outer: 1.41, inner: 1.185, face: 0.36, field: 0.16 } as const;

/** The bracket beside the block on the right: hollow from the cornice down to a small volute at its outer end. */
const EAR: readonly V2[] = [
  [HEAD.half - 0.02, HEAD.strip[1] - 0.01], [1.28, HEAD.strip[1] - 0.01], ...arc(1.285, 3.625, 0.085, 0.085, -Math.PI / 2, Math.PI * 0.62, 8),
  ...arc(1.25, HEAD.block[1], 0.27, 0.185, -Math.PI / 2, -Math.PI, 6), [HEAD.half - 0.02, HEAD.block[1]],
];

/** One doorway on the balcony, about its own axis. */
const upperDoor = lazy(() => {
  const b = new MeshBuilder();
  reveal(b, 0, HALL_DOOR.head, 0);
  architrave(b, 0, HALL_DOOR.head, 0.355, 0);
  const [y0, y1] = HEAD.strip;
  against(b, -1.47, 1.47, 0.09, [[0, y0], [0.02, y0 + 0.01], [0.05, y0 + 0.05], [0.06, y0 + 0.07], [0.06, y1 - 0.04], [0.02, y1]]);
  const [b0, b1] = HEAD.block;
  panelled(b, 2 * HEAD.half, b1 - b0, 0.12, 0.25, 0.065, 0.035, at(-HEAD.half, b0, 0));
  for (const s of SIDES) {
    plate(b, s > 0 ? EAR : EAR.map(([x, y]): V2 => [-x, y]).reverse(), [], 0, 0.1, false);
    const mark = b.vertexCount;
    boss(b, s * 1.285, 3.625, 0.055, 0.055, 0.035, 0, 7);
    boss(b, s * 1.09, 3.665, 0.13, 0.05, 0.03, s * -0.5, 6);
    b.transform(mark, at(0, 0, 0.1));
  }
  const top = HEAD.cornice;
  against(b, 0.235 - HEAD.end, HEAD.end - 0.235, 0.14, [[0, b1 - 0.02], [0.02, b1 - 0.01], [0.05, 3.9], [0.07, 3.95], [0.19, 3.955], [0.19, 4.02], [0.21, 4.03], [0.235, top]]);
  const { centre, outer, inner, face, field } = PEDIMENT;
  const [t0, t1] = [Math.acos(HEAD.end / outer), Math.asin((top - 0.01 - centre) / inner)];
  const hollow = arc(0, centre, inner, inner, t1, Math.PI - t1, 14);
  plate(b, [[HEAD.end, top - 0.01], ...arc(0, centre, outer, outer, t0, Math.PI - t0, 18), [-HEAD.end, top - 0.01], ...[...hollow].reverse()], [], 0, face, false);
  plate(b, hollow, [], 0, field, false);
  return b.build();
});

// --- Under the balcony ---------------------------------------------------------------------------------------------------------------------------------------
/** The wall stands out this far under the balcony, as far as the bay reaches: to the beam from the pier (./hall-linings.ts). */
const LOW = { face: 0.12, end: 7.62 } as const;
/** The paired pilasters: their edges and how far they stand out from the shell. The inner ones are the jambs of the way in. */
const PAIR = [{ x: [WAY_IN.half, 3.15], z: 0.24 }, { x: [3.27, 4.02], z: 0.37 }] as const;
/** The entablature over them, from the way in's head up into the ceiling, as (out from the plan, height), and its dentils for `blocks`. */
const ENTABLATURE: readonly V2[] = [
  [0, WAY_IN.head], [0, -0.83], [0.014, -0.825], [0.034, -0.78], [0.034, -0.68], [0.1, -0.675], [0.115, -0.655], [0.21, -0.65], [0.21, -0.575], [0.225, -0.565], [0.25, -0.53], [0.29, -0.475], [0.3, -0.47], [0.3, -0.44],
];
const DENTILS = [0.13, 0.08, 0.03, 0.09, -0.77, -0.679] as const;
const PAIR_CAP: readonly V2[] = [[0, -1.52], [0.02, -1.515], [0.02, -1.49], [0, -1.485], [0, -1.38], [0.015, -1.37], [0.035, -1.33], [0.085, -1.26], [0.09, -1.245], [0.09, -1.2], [0.1, -1.195], [0.1, WAY_IN.head + 0.005]];

/** One doorway under the balcony, about its own axis: a plain frieze between two consoles that carry a cornice. */
const lowerDoor = lazy(() => {
  const b = new MeshBuilder();
  const { half, low } = HALL_DOOR;
  const [wide, face] = [0.25, LOW.face];
  reveal(b, FOOT, low, face);
  architrave(b, FOOT, low, wide, face);
  const [frieze, top] = [low + wide - 0.02, low + 0.64];
  b.box([-half - wide, frieze, face - 0.01], [half + wide, top + 0.01, face + 0.03], ['-z']);
  for (const s of SIDES) scrollConsole(b, at(s * (half + wide + 0.1), top - 0.72, face), 0.18, 0.74, 0.25);
  against(b, -half - wide, half + wide, face + 0.1, [[0, top], [0.015, top + 0.005], [0.04, top + 0.05], [0.06, top + 0.07], [0.19, top + 0.075], [0.19, top + 0.17], [0.205, top + 0.18], [0.225, top + 0.21], [0.24, top + 0.25], [0.24, top + 0.27]], face - 0.01);
  return b.build();
});

/** Moulded stone of the whole bay (`hall.trim`). */
const dressings = lazy(() => {
  const b = new MeshBuilder();
  for (const s of SIDES) {
    b.append(upperDoor(), at(s * HALL_DOOR.x, 0, 0));
    b.append(lowerDoor(), at(s * HALL_DOOR.x, 0, 0));
    // What the pilaster of the arch and the door's architrave leave of the wall between them.
    const [x0, x1] = span(s, PILASTER.x[1] - 0.03, HALL_DOOR.x - HALL_DOOR.half - 0.34);
    b.box([x0, -0.01, -0.01], [x1, HEAD.strip[0] + 0.03, 0.02], ['-z']);
    for (const { x, z } of PAIR) against(b, ...span(s, x[0], x[1]), z, [...foot(1, FOOT), ...PAIR_CAP], LOW.face - 0.01);
    against(b, ...span(s, HALL_DOOR.x + HALL_DOOR.half + 0.25, LOW.end), LOW.face, foot(0.8, FOOT), LOW.face - 0.01);
  }
  const [[, inner], [outer0, outer1]] = [PAIR[0].x, PAIR[1].x];
  const step = (inner + outer0) / 2;
  const right: V2[] = [[step, PAIR[0].z], [step, PAIR[1].z], [outer1, PAIR[1].z], [outer1, LOW.face], [LOW.end, LOW.face]];
  const front: V2[] = [...right.map(([x, z]): V2 => [-x, z]).reverse(), ...right];
  risen(b, [...front, [LOW.end, 0.02], [-LOW.end, 0.02]], ENTABLATURE);
  blocks(b, front, false, ...DENTILS);
  return b.build();
});

/** Coursed stone under the balcony, open at the doors, and the lining of the way in (`hall.wall`). */
const coursed = lazy(() => {
  const b = new MeshBuilder();
  const out = HALL_DOOR.half + LINING;
  for (const s of SIDES) {
    const line: V2[] = [
      [WAY_IN.half + LINING, FOOT], [HALL_DOOR.x - out, FOOT], [HALL_DOOR.x - out, HALL_DOOR.low + LINING], [HALL_DOOR.x + out, HALL_DOOR.low + LINING], [HALL_DOOR.x + out, FOOT], [LOW.end, FOOT],
      [LOW.end, WAY_IN.head + 0.05], [WAY_IN.half + LINING, WAY_IN.head + 0.05],
    ];
    plate(b, s > 0 ? line : line.map(([x, y]): V2 => [-x, y]).reverse(), [], 0, LOW.face, false);
    const [x0, x1] = span(s, WAY_IN.half, WAY_IN.half + LINING);
    b.box([x0, FOOT - FLOORING, THROUGH], [x1, WAY_IN.head + 0.01, LOW.face - 0.01]);
  }
  b.box([-WAY_IN.half - 0.01, WAY_IN.head, THROUGH], [WAY_IN.half + 0.01, WAY_IN.head + LINING, 0.02]);
  return b.build();
});

export function stairBay(kit: Kit): void {
  kit.add(arches(), hall.arch, HERE);
  kit.add(terracotta(), hall.terracottaDark, HERE);
  kit.add(dressings(), hall.trim, HERE);
  kit.add(coursed(), hall.wall, HERE);
  // The hall's floor runs on through every opening; under the arch it ends in the middle of the stair's balustrade, where the bridge's own begins.
  const floor = (x0: number, x1: number, y: number, back: number): void => {
    box(kit, hall.floor, [x0, SECOND + y - FLOORING, back], [x1, SECOND + y, HALL_WEST_Z]);
  };
  floor(-HALL_ARCH.half - 0.05, HALL_ARCH.half + 0.05, 0, HALL_WEST_Z - 0.44);
  floor(-WAY_IN.half - 0.01, WAY_IN.half + 0.01, FOOT, HALL_WEST_WALL_Z);
  for (const s of SIDES) {
    const [x0, x1] = span(s, HALL_DOOR.x - HALL_DOOR.half - 0.01, HALL_DOOR.x + HALL_DOOR.half + 0.01);
    for (const y of [0, FOOT]) floor(x0, x1, y, HALL_WEST_WALL_Z);
  }
}
