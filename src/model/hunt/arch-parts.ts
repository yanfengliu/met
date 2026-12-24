/**
 * The dressed stone of the three great arches: the archivolt with its eggs and beads, the inner order's moulded ring that runs down the jambs, the impost
 * blocks that return into the reveal, and the entablature and pilasters of the entrance's screen.
 * Evidence: Schneider 2019 (front-axis, zoomed) for the radii, heights and widths; PerpetualTraveler 2022 (entrance-up) for the sections, seen from below:
 * the outer ring's dark egg moulding, the row of beads cut into the fascia, the imposts' dentils and deep soffits, the plain coursed soffits of both orders,
 * and the entrance's architrave with its row of small round bosses.
 * Frame: origin on the arch's axis at the springing line, on the wall's face; +Z out of the building.
 */
import * as THREE from 'three';

import { along, ProfilePen, type V3 } from '../lib/index.js';
import { cached } from '../lib/cache.js';
import { against } from '../lib/shown.js';
import { sweepInto } from '../lib/sweep.js';
import { archPath, CarvedBuilder, studInto } from './carve.js';
import { ARCH_CLEAR_X, ARCH_INNER_SPAN, ARCH_OUTER_SPAN, ARCH_SKIN, ARCH_SPRING_Y, IMPOST_H, IMPOST_REACH_X, LANDING, MAIN, SCREEN_ENTABLATURE_TOP_Y, SCREEN_HEAD_Y, SCREEN_PILASTER } from './dims.js';
import { LUNETTE_FACE_Z, tympanum } from './lunette.js';

const HALF = ARCH_INNER_SPAN / 2;
const OUTER = ARCH_OUTER_SPAN / 2;
const Z = new THREE.Vector3(0, 0, 1);

/** Studs round an arch: `count` of them at radius `r` and depth `z`, `rt` by `rr` in half-size round and across the ring, but none within `key` metres of the crown, where the keystone lies over them. */
function ringOfStuds(b: CarvedBuilder, r: number, z: number, count: number, rt: number, rr: number, h: number, sides: number, turn: number, key: number): void {
  for (let k = 0; k < count; k++) {
    const a = (Math.PI * (k + 0.5)) / count;
    if (Math.abs(r * Math.cos(a)) < key) continue;
    const radial = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
    // Round the ring first, then across it inward: their cross product is +Z.
    const round = new THREE.Vector3().crossVectors(radial, Z);
    studInto(b, new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), z), round, radial, rt, rr, h, sides, { sink: 0.02, turn });
  }
}

/**
 * The archivolt, 0.78 m wide: from the opening out, a small roll on the arris, a fascia, beads in a channel, a second fascia, eggs on a hollow, and a
 * fillet. Dirt lies in the channel and between the eggs.
 */
function outerRing(b: CarvedBuilder): void {
  // It starts 3 cm inside the opening, clear of the wall's own, whose facets cut 1.2 cm inside the true circle.
  const profile = new ProfilePen(-0.03, 0)
    .to(0.79, 0).to(0.79, 0.19).quarter(-0.05, 0.05, true, 2).to(0.7, 0.24).to(0.7, 0.19).to(0.56, 0.12).to(0.56, 0.17)
    .to(0.37, 0.17).to(0.37, 0.11).to(0.29, 0.11).to(0.29, 0.15).to(0.1, 0.15).to(0.1, 0.12).to(0.075, 0.12).to(0.07, 0.15).to(0, 0.15).to(-0.03, 0.12)
    .close();
  b.soot = (x, y, z) => {
    const d = Math.hypot(x, Math.max(0, y)) - OUTER;
    if (d > 0.77) return 0.5;
    if (d > 0.5) return z < 0.18 ? 0.35 : 0.08;
    return d > 0.27 && d < 0.39 && z < 0.14 ? 0.45 : 0.05;
  };
  b.joints = 'upright';
  // Its back is on the wall.
  sweepInto(b, profile, archPath(OUTER, 0, 40), { up: [0, 0, 1], omit: [0] });
  b.joints = 'none';
  // Eggs 0.12 m apart, beads 0.13 m apart (front-axis: eight or nine eggs a metre round the outer edge).
  b.soot = 0.1;
  ringOfStuds(b, OUTER + 0.63, 0.15, 152, 0.043, 0.075, 0.06, 6, 0, 0.46);
  b.soot = 0.02;
  ringOfStuds(b, OUTER + 0.33, 0.115, 128, 0.048, 0.042, 0.05, 4, Math.PI / 4, 0.37);
}

/**
 * The inner order's ring: a fillet, a hollow and a broad roll over the opening's arris, carried down the jambs to the landing (front-axis, side arches),
 * and the plain reveal that runs back from it, flush, to the screen (entrance-up).
 */
function innerRing(b: CarvedBuilder): void {
  const r = ARCH_CLEAR_X;
  const deep = LUNETTE_FACE_Z + ARCH_SKIN;
  const profile = new ProfilePen(0, deep)
    .to(0.1, deep).to(0.1, 0).to(0.36, 0).to(0.36, 0.05).to(0.325, 0.075).to(0.3, 0.075).to(0.285, 0.045).to(0.26, 0.045).to(0.25, 0.09).to(0.225, 0.095).to(0.215, 0.06)
    .to(0.2, 0.07).quarter(-0.09, 0.09, true, 3).to(0.09, 0.16).quarter(-0.09, -0.09, true, 3)
    .close();
  const mark = b.vertexCount;
  b.joints = 'all';
  b.soot = (x, y, z) => (z < 0.055 && Math.hypot(x, Math.max(0, y)) - r > 0.2 ? 0.4 : 0.03);
  // Its inner end stands on the screen, and the back of the ring on the wall.
  sweepInto(b, profile, archPath(r, LANDING - ARCH_SPRING_Y, 40), { up: [0, 0, 1], omit: [0, 2] });
  b.transform(mark, new THREE.Matrix4().makeTranslation(0, 0, -ARCH_SKIN));
}

/**
 * One impost: a small entablature on the pier's face that turns the corner into the reveal and dies on the inner order. `side` is +1 north, −1 south.
 * Over its return a steep wash sheds the rain (front-axis: the pale triangle between the archivolt's foot and the inner order).
 */
function impost(b: CarvedBuilder, side: 1 | -1): void {
  const H = IMPOST_H;
  const profile = new ProfilePen(0, 0)
    .to(0.045, 0).half(0, 0.13, 0.02, 3).to(0.075, 0.13).to(0.075, 0.38).to(0.115, 0.4).to(0.115, 0.6).quarter(0.05, 0.1, true, 3)
    .to(0.15, 0.71).to(0.15, 0.89).to(0.31, 0.9).to(0.31, 1.03).to(0.335, 1.05).cyma(0.055, 0.12, 'recta', 2).to(0.4, 1.17).to(0.4, H - 0.01).to(0, H)
    .close();
  const [near, far] = [OUTER, IMPOST_REACH_X];
  const y = -H;
  // Outward is right of travel seen from above: along the face toward +X, and out of the reveal.
  const path: V3[] = side === 1 ? [[near, y, -ARCH_SKIN], [near, y, 0], [far, y, 0]] : [[-far, y, 0], [-near, y, 0], [-near, y, -ARCH_SKIN]];
  b.soot = (_x, py, pz) => {
    const h = py + H;
    const level = h > 1.16 ? 0.6 : h > 0.6 && h < 1.02 ? 0.25 : 0.12;
    return pz < -0.02 ? level + 0.08 : level;
  };
  b.joints = 'upright';
  sweepInto(b, profile, path, { omit: [-1] });
  b.joints = 'none';
  b.soot = 0.12;
  for (const m of along(path, 0.145, { margin: 0.1, outward: 0.15 })) {
    const mark = b.vertexCount;
    b.box([-0.045, 0.735, -0.004], [0.045, 0.865, 0.075], ['-z']);
    b.transform(mark, m);
  }
  const wash = [[near, 0], [near - 0.38, 0], [near, 0.62]] as const;
  const corner = (k: number, z: number): THREE.Vector3 => new THREE.Vector3(side * (wash[k]?.[0] ?? 0), wash[k]?.[1] ?? 0, z);
  const [z0, z1] = [-ARCH_SKIN, 0.02];
  b.soot = 0.45;
  const faces = [
    [corner(0, z1), corner(2, z1), corner(1, z1)],
    [corner(1, z1), corner(2, z1), corner(2, z0), corner(1, z0)],
    [corner(2, z1), corner(0, z1), corner(0, z0), corner(2, z0)],
    [corner(0, z1), corner(1, z1), corner(1, z0), corner(0, z0)],
  ];
  // Listed for the north side, whose section runs from the pier toward the opening; the south side is its mirror image.
  for (const f of faces) b.polygon(side === 1 ? f : [...f].reverse());
}

/** Everything one arch wears: both rings, both imposts, and the lunette's tympanum behind them. */
export function archDressing(): THREE.BufferGeometry {
  return cached('hunt-arch-dressing', {}, () => {
    const b = new CarvedBuilder();
    outerRing(b);
    innerRing(b);
    impost(b, 1);
    impost(b, -1);
    b.include(tympanum(), new THREE.Matrix4().makeTranslation(0, 0, LUNETTE_FACE_Z));
    // The imposts' inner ends are on the inner order, the lunette's sill's in the jambs.
    return against(b.build(), ['-z', -ARCH_SKIN, undefined, [-IMPOST_H, 0]], ['-x', -ARCH_CLEAR_X], ['+x', ARCH_CLEAR_X]);
  });
}

/** Faces of the entrance's screen, in the arch's frame: the pilasters' and the lintel's. */
const FACE = LUNETTE_FACE_Z;
/** How far the doors' cornice stands out from it, and so the plane of the cornice's front edge. */
const DOOR_CORNICE_P = 0.37;
export const DOOR_CORNICE_Z = FACE + DOOR_CORNICE_P;

/**
 * The entrance's entablature, from the columns' heads to the ledge under the banner: a two-stepped architrave with a boss every 1.25 m along its lower
 * edge, a small hollow moulding, a plain frieze, a course of dentils under eggs, a corona and a cyma (entrance-up; front-axis for the heights).
 */
function doorEntablature(b: CarvedBuilder): void {
  const y0 = SCREEN_HEAD_Y - ARCH_SPRING_Y;
  const H = SCREEN_ENTABLATURE_TOP_Y - SCREEN_HEAD_Y;
  const back = -0.55;
  const profile = new ProfilePen(back, 0)
    .to(0.03, 0).to(0.03, 0.15).to(0.06, 0.16).to(0.06, 0.47).to(0.075, 0.48).quarter(0.05, 0.06, false, 3).to(0.14, 0.56).to(0.14, 0.6).to(0.04, 0.62)
    .to(0.04, 0.95).to(0.06, 0.96).to(0.06, 1.0).to(0.05, 1.01).to(0.05, 1.18).quarter(0.05, 0.06, true, 2).to(0.115, 1.25).to(0.27, 1.26).to(0.27, 1.43)
    .to(0.29, 1.45).cyma(0.07, 0.13, 'recta', 2).to(DOOR_CORNICE_P, 1.58).to(DOOR_CORNICE_P, 1.66).to(0.02, H).to(back, H)
    .close();
  b.soot = (_x, y, z) => {
    const h = y - y0;
    if (h > 1.62) return 0.6;
    if (h > 0.94 && h < 1.42) return z - FACE < 0.2 ? 0.25 : 0.12;
    return z - FACE < -0.02 ? 0.2 : 0.1;
  };
  // Its back is a wall that the vestibule sees, coursed as the others are.
  b.joints = (_nx, _ny, nz) => (nz < -0.9 ? 'all' : 'upright');
  sweepInto(b, profile, [[-HALF, y0, FACE], [HALF, y0, FACE]]);
  b.joints = 'none';
  b.soot = 0.12;
  const n = 63;
  for (let k = 0; k < n; k++) {
    const x = -HALF + (ARCH_INNER_SPAN * (k + 0.5)) / n;
    b.box([x - 0.043, y0 + 1.03, FACE + 0.045], [x + 0.043, y0 + 1.165, FACE + 0.115], ['-z']);
  }
  // Seven bosses hang on the lower fascia's edge (front-axis: at 0, ±1.25, ±2.5 and ±3.75 m).
  b.soot = 0.1;
  for (let k = -3; k <= 3; k++) studInto(b, new THREE.Vector3(k * 1.25, y0 + 0.17, FACE + 0.055), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), 0.085, 0.085, 0.035, 12, { sink: 0.03, lean: 0.4 });
}

/** The entrance's two pilasters: moulded cap and base, each turned from the face into the doorway's reveal, and the plain shaft between. */
function doorPilasters(b: CarvedBuilder): void {
  const y0 = MAIN - ARCH_SPRING_Y;
  const y1 = SCREEN_HEAD_Y - ARCH_SPRING_Y;
  const cap = new ProfilePen(0, 0).to(0.02, 0).half(0, 0.045, 0.015, 2).to(0.02, 0.045).to(0.012, 0.13).quarter(0.05, 0.08, true, 3).to(0.075, 0.22).to(0.075, 0.27).quarter(0.045, 0.07, false, 2).to(0.13, 0.35).to(0.13, 0.42).to(0, 0.42).close();
  const base = new ProfilePen(0, 0).to(0.12, 0).to(0.12, 0.13).to(0.1, 0.13).half(-0.02, 0.1, 0.035, 5).to(0.06, 0.24).quarter(-0.04, 0.07, false, 3).to(0, 0.33).close();
  for (const s of [1, -1] as const) {
    const [near, far] = [s * (HALF - SCREEN_PILASTER), s * HALF];
    const turn = (y: number): V3[] => (s === 1 ? [[near, y, FACE - 0.5], [near, y, FACE], [far, y, FACE]] : [[far, y, FACE], [near, y, FACE], [near, y, FACE - 0.5]]);
    b.soot = (_x, y) => (y > y1 - 0.02 ? 0.4 : y > y1 - 0.38 ? 0.16 : 0.08);
    sweepInto(b, cap, turn(y1 - 0.42), { omit: [-1] });
    b.soot = (_x, y) => (y < y0 + 0.12 ? 0.25 : 0.12);
    sweepInto(b, base, turn(y0), { profileCreaseDeg: 50, omit: [-1] });
  }
}

/** The entrance's own dressing, in the central arch alone. */
export function entranceDressing(): THREE.BufferGeometry {
  return cached('hunt-entrance-dressing', {}, () => {
    const b = new CarvedBuilder();
    doorEntablature(b);
    doorPilasters(b);
    // Their ends are in the jambs.
    return against(b.build(), ['-x', -HALF], ['+x', HALF]);
  });
}
