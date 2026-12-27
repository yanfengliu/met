/**
 * The dressed stone of the three great arches: the archivolt with its leaves and beads, the inner order's moulded ring that runs down the jambs, the impost
 * blocks that return into the reveal, the poles that the banners are laced to, and the entablature and pilasters of the entrance's screen.
 * Evidence: Schneider 2019 (front-axis, zoomed) for the radii, heights and widths; Epicgenius 2023 (frame 31) for the archivolt's; PerpetualTraveler 2022
 * (entrance-up) for the sections, seen from below: the outer ring's band of leaves, the row of beads cut into the fascia, the imposts' dentils and deep soffits, the
 * plain coursed soffits of both orders, and the entrance's architrave with its row of small round bosses.
 * Frame: origin on the arch's axis at the springing line, on the wall's face; +Z out of the building.
 */
import * as THREE from 'three';

import { along, ProfilePen, type V3 } from '../lib/index.js';
import { cached } from '../lib/cache.js';
import { tubeInto } from '../lib/organic.js';
import { against } from '../lib/shown.js';
import { archPath, CarvedBuilder, ogee, studInto } from './carve.js';
import { ARCH_CLEAR_X, ARCH_INNER_SPAN, ARCH_OUTER_SPAN, ARCH_RUNS, ARCH_SKIN, ARCH_SPRING_Y, IMPOST_H, IMPOST_REACH_X, LANDING, LUNETTE_SILL_Y, MAIN, RING_RUNS, SCREEN_ENTABLATURE_TOP_Y, SCREEN_HEAD_Y, SCREEN_PILASTER } from './dims.js';
import { sweepSooted } from './hollow.js';
import { LUNETTE_FACE_Z, tympanum } from './lunette.js';

const HALF = ARCH_INNER_SPAN / 2;
const OUTER = ARCH_OUTER_SPAN / 2;
/** The facets of a ring over its half circle. Even the outermost lip lies within 6 mm of a true circle. */
const FACETS = 36;

/**
 * The archivolt, 0.85 m wide (./dims.ts ARCH_RUNS): from the opening out, two flat bands with a black line between, a round in a groove, a broader fascia, and a moulding that
 * curves out under the outer fillet. The finish cuts the round into beads and reels and the curve into leaves, and draws the lines (../finish-carving.ts).
 */
function outerRing(b: CarvedBuilder): void {
  const { bead: [b0, b1], leaf: [l0, l1], edge } = ARCH_RUNS;
  // It starts 3 cm inside the opening, clear of the wall's own, whose facets cut 1.2 cm inside the true circle.
  const pen = new ProfilePen(-0.03, 0).to(edge, 0).to(edge, 0.2).quarter(-0.04, 0.04, true, 3).to(l1 + 0.006, 0.24).to(l1, 0.22);
  const profile = ogee(pen, l0 - 0.004 - l1, -0.07, true).to(b1 + 0.004, 0.15).to(b1, 0.132).half(b0 - b1, 0, 0.026, 6).to(b0 - 0.004, 0.137).to(-0.03, 0.137).close();
  b.soot = (x, y) => {
    const d = Math.hypot(x, Math.max(0, y)) - OUTER;
    return d > edge - 0.02 ? 0.25 : d > l0 && d < l1 ? 0.1 : 0.03;
  };
  b.joints = 'uprightRun';
  // Its back is on the wall.
  sweepSooted(b, profile, archPath(OUTER, 0, FACETS), { up: [0, 0, 1], omit: [0], floor: 0, reach: 0.2, line: 0 });
  b.joints = 'none';
}

/**
 * The inner order's ring: a broad flat fascia round the opening, a narrow fillet between two fine lines, and a plain band that hollows out under the outer fillet (Epicgenius 2023, frame 31;
 * Haklai 2012), carried as a plain strip down the jambs to the landing (Schneider 2019, side arches); and the plain reveal that runs back from it, flush, to the screen (entrance-up). The
 * finish draws the lines, and each step lies straight behind one, so that no sliver of it shows from the avenue.
 */
function innerRing(b: CarvedBuilder): void {
  const r = ARCH_CLEAR_X;
  const deep = LUNETTE_FACE_Z + ARCH_SKIN;
  const { lines: [near, far, under], edge } = RING_RUNS;
  const profile = new ProfilePen(0, deep)
    .to(0.1, deep).to(0.1, 0).to(edge, 0).to(edge, 0.115).to(under, 0.115).to(under, 0.082).to(far, 0.082).to(far, 0.105).to(near, 0.105).to(near, 0.1).to(0, 0.1)
    .close();
  const mark = b.vertexCount;
  b.joints = 'allRun';
  // Its outer side is black, on the jambs too.
  b.soot = (x, y, z) => (z < 0.114 && Math.hypot(x, Math.max(0, y)) > r + edge - 0.01 ? 0.85 : 0.03);
  // Its inner end stands on the screen, and the back of the ring on the wall.
  sweepSooted(b, profile, archPath(r, LANDING - ARCH_SPRING_Y, FACETS), { up: [0, 0, 1], omit: [0, 2], floor: 0, reach: 0.2 });
  b.transform(mark, new THREE.Matrix4().makeTranslation(0, 0, -ARCH_SKIN));
}

/**
 * One impost: a small entablature on the pier's face that turns the corner into the reveal and dies on the inner order. `side` is +1 north, −1 south.
 * Its dentils stand 10 cm apart, over a hollow that is dark all along (Schneider 2019, zoomed). Over its return a steep wash sheds the rain (front-axis: the pale
 * triangle between the archivolt's foot and the inner order).
 */
function impost(b: CarvedBuilder, side: 1 | -1): void {
  const H = IMPOST_H;
  const profile = new ProfilePen(0, 0)
    .to(0.02, 0).to(0.02, 0.03).to(0.05, 0.03).half(0, 0.1, 0.03, 3).to(0.05, 0.13).to(0.05, 0.15).to(0.075, 0.152).to(0.075, 0.388).to(0.06, 0.39).to(0.06, 0.406).to(0.11, 0.41)
    .to(0.11, 0.55).to(0.085, 0.56).quarter(0.055, 0.1, true, 3).to(0.14, 0.67).to(0.14, 0.815).to(0.31, 0.83).to(0.31, 1.0).to(0.295, 1.002).to(0.295, 1.02).to(0.335, 1.025).cyma(0.055, 0.135, 'recta', 2).to(0.4, 1.17)
    .to(0.4, H - 0.01).to(0, H)
    .close();
  const [near, far] = [OUTER, IMPOST_REACH_X];
  const y = -H;
  // Outward is right of travel seen from above: along the face toward +X, and out of the reveal.
  const path: V3[] = side === 1 ? [[near, y, -ARCH_SKIN], [near, y, 0], [far, y, 0]] : [[-far, y, 0], [-near, y, 0], [-near, y, -ARCH_SKIN]];
  b.soot = (_x, py, pz) => {
    const h = py + H;
    const level = h > 1.16 || (h > 0.55 && h < 0.82) ? 0.62 : 0.06;
    return pz < -0.02 ? level + 0.08 : level;
  };
  b.joints = 'upright';
  sweepSooted(b, profile, path, { omit: [-1], wall: 0 });
  b.joints = 'none';
  b.soot = 0.03;
  for (const m of along(path, 0.103, { margin: 0.1, outward: 0.15 })) {
    const mark = b.vertexCount;
    b.box([-0.03, 0.685, -0.014], [0.03, 0.785, 0.085], ['-z']);
    b.transform(mark, m);
  }
  const wash = [[near, 0], [near - 0.38, 0], [near, 0.62]] as const;
  const corner = (k: number, z: number): THREE.Vector3 => new THREE.Vector3(side * (wash[k]?.[0] ?? 0), wash[k]?.[1] ?? 0, z);
  const [z0, z1] = [-ARCH_SKIN, 0.02];
  b.soot = 0.55;
  const faces = [
    [corner(0, z1), corner(2, z1), corner(1, z1)],
    [corner(1, z1), corner(2, z1), corner(2, z0), corner(1, z0)],
    [corner(2, z1), corner(0, z1), corner(0, z0), corner(2, z0)],
    [corner(0, z1), corner(1, z1), corner(1, z0), corner(0, z0)],
  ];
  // Listed for the north side, whose section runs from the pier toward the opening; the south side is its mirror image.
  for (const f of faces) b.polygon(side === 1 ? f : [...f].reverse());
}

/** Where the poles stand that a banner is laced to (./banners.ts): from the arch's axis, clear of the jambs, and from the wall's face. */
export const BANNER_POLE = { x: ARCH_CLEAR_X - 0.0165, z: -0.57 } as const;

/**
 * What shows at the two sides of a banner (entrance-up; Epicgenius 2023, frame 45): a thin pale pole up each jamb from the landing to over the lunette's sill, and a
 * hand's width of the screen's entablature beside the cloth, before the plain courses that the side arches have behind theirs (./arches.ts). Over the doors that
 * piece lies buried in the whole one.
 */
function besideBanner(b: CarvedBuilder): void {
  const y0 = SCREEN_HEAD_Y - ARCH_SPRING_Y + 0.008;
  const H = SCREEN_ENTABLATURE_TOP_Y - SCREEN_HEAD_Y;
  const profile = new ProfilePen(-0.2, 0)
    .to(0.05, 0).to(0.05, 0.45).to(0.13, 0.555).to(0.13, 0.6).to(0.03, 0.62).to(0.03, 1.18).to(0.105, 1.25).to(0.26, 1.26).to(0.26, 1.42).to(0.35, 1.58).to(0.35, 1.64).to(0.02, H - 0.02).to(-0.2, H - 0.02)
    .close();
  b.joints = 'none';
  for (const s of [-1, 1]) {
    const [near, far] = [s * 3.78, s * HALF];
    b.soot = (_x, y) => (y - y0 > 0.99 && y - y0 < 1.24 ? 0.95 : y - y0 > 1.6 || (y - y0 > 0.6 && y - y0 < 0.66) ? 0.7 : 0.2);
    sweepSooted(b, profile, [[Math.min(near, far), y0, LUNETTE_FACE_Z], [Math.max(near, far), y0, LUNETTE_FACE_Z]], { omit: [-1], wall: 0.02 });
    b.soot = 0.15;
    const x = s * BANNER_POLE.x;
    tubeInto(b, [new THREE.Vector3(x, LANDING - ARCH_SPRING_Y, BANNER_POLE.z), new THREE.Vector3(x, LUNETTE_SILL_Y - ARCH_SPRING_Y - 0.36, BANNER_POLE.z)], [0.014, 0.014], 6);
  }
}

/** Everything one arch wears: both rings, both imposts, the lunette's tympanum behind them, and what shows beside its banner. */
export function archDressing(): THREE.BufferGeometry {
  return cached('hunt-arch-dressing', {}, () => {
    const b = new CarvedBuilder();
    outerRing(b);
    innerRing(b);
    besideBanner(b);
    impost(b, 1);
    impost(b, -1);
    b.include(tympanum(), new THREE.Matrix4().makeTranslation(0, 0, LUNETTE_FACE_Z));
    // The imposts' inner ends are on the inner order, the lunette's sill's in the jambs.
    return against(b.build(), ['-z', -ARCH_SKIN, undefined, [-IMPOST_H, 0]], ['-x', -ARCH_CLEAR_X], ['+x', ARCH_CLEAR_X], ['-x', -HALF], ['+x', HALF]);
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
    .to(0.03, 0).to(0.03, 0.14).to(0.01, 0.145).to(0.01, 0.165).to(0.06, 0.17).to(0.06, 0.45).to(0.035, 0.455).to(0.035, 0.485).to(0.075, 0.49).quarter(0.05, 0.05, false, 3).to(0.14, 0.555).to(0.14, 0.6).to(0.04, 0.62)
    .to(0.04, 0.94).to(0.07, 0.95).to(0.07, 0.99).to(0.045, 1.0).to(0.045, 1.18).quarter(0.05, 0.06, true, 2).to(0.115, 1.25).to(0.27, 1.26).to(0.27, 1.42).to(0.25, 1.425).to(0.25, 1.445)
    .to(0.29, 1.45).cyma(0.07, 0.13, 'recta', 2).to(DOOR_CORNICE_P, 1.58).to(DOOR_CORNICE_P, 1.66).to(0.02, H).to(back, H)
    .close();
  b.soot = (_x, y, z) => {
    const h = y - y0;
    if (h > 1.62) return 0.6;
    if (h > 0.995 && h < 1.19) return z - FACE < 0.2 ? 0.5 : 0.12;
    return z - FACE < -0.02 ? 0.2 : 0.05;
  };
  // Its back is a wall that the vestibule sees, coursed as the others are.
  b.joints = (_nx, _ny, nz) => (nz < -0.9 ? 'all' : 'upright');
  sweepSooted(b, profile, [[-HALF, y0, FACE], [HALF, y0, FACE]], { omit: [], wall: 0.02 });
  b.joints = 'none';
  b.soot = 0.03;
  const n = 63;
  for (let k = 0; k < n; k++) {
    const x = -HALF + (ARCH_INNER_SPAN * (k + 0.5)) / n;
    b.box([x - 0.043, y0 + 1.03, FACE + 0.04], [x + 0.043, y0 + 1.165, FACE + 0.12], ['-z']);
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
  const base = new ProfilePen(0, 0).to(0.12, 0).to(0.12, 0.13).to(0.09, 0.132).half(-0.02, 0.09, 0.035, 5).to(0.045, 0.225).to(0.045, 0.245).to(0.06, 0.25).quarter(-0.04, 0.07, false, 3).to(0, 0.33).close();
  for (const s of [1, -1] as const) {
    const [near, far] = [s * (HALF - SCREEN_PILASTER), s * HALF];
    const turn = (y: number): V3[] => (s === 1 ? [[near, y, FACE - 0.5], [near, y, FACE], [far, y, FACE]] : [[far, y, FACE], [near, y, FACE], [near, y, FACE - 0.5]]);
    b.soot = (_x, y) => (y > y1 - 0.02 ? 0.4 : 0.05);
    sweepSooted(b, cap, turn(y1 - 0.42), { omit: [-1], wall: 0 });
    b.soot = (_x, y) => (y < y0 + 0.12 ? 0.2 : 0.06);
    sweepSooted(b, base, turn(y0), { profileCreaseDeg: 50, omit: [-1], wall: 0 });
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
