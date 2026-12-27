/**
 * The Great Hall's end bays over the balcony, one at each end of the nave (P1 and P2, both rectified to the end wall): a plaster barrel as wide as the nave
 * behind the last transverse arch, on the end wall right under it a stone arch like the others, on imposts in line with the piers', and inside that arch
 * a shallow recess of terracotta with a carved stone ring round a lighter field. Before it a case front (./hall-cases.ts) runs across the balcony.
 */
import * as THREE from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { MeshBuilder, type V2 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { HALL_X, NAVE_MID_Z, SECOND } from './dims.js';
import { archivolt, dressed, faceV } from './hall-arches.js';
import { against, arc, archFill, archRing, archSweep, blocks, lazy, plate, type ArchLines } from './hall-build.js';
import { caseFront } from './hall-cases.js';
import { BAND, END_BAY, END_CASES, IMPOST_TOP, NAVE_HALF, PIER, PLINTH, SPRING } from './hall-dims.js';
import { ARCH_FACE } from './hall-finish.js';
import { hall } from './hall-materials.js';
import { BASE_PROFILE } from './hall-niche.js';
import { IMPOST_BAND, IMPOST_DENTILS, IMPOST_PROFILE } from './hall-piers.js';
import { print } from './hall-print.js';
import { FLOODS } from './lamps.js';
import { at } from './shapes.js';

/** Both ends are one shape, drawn for the north end looking south into the nave: local +Z is toward the nave, z = 0 the wall that carries the arch. */
const FACE = END_BAY.wall;
const along = (x: number): number => FACE - x;
const SHELL = along(HALL_X) + 0.005;
const RECESS = along(END_BAY.recess);

/**
 * The arch's opening and the ring's two lines, round on the arches' one centre, and the steps round them all, the same for each so that their edges meet. P1 and
 * P2 together put the arch a quarter of a metre further back, 6.38 m in radius, its recess cut into the end wall. That wall is whole here, so the recess stands
 * before it, and the arch has the radius that lies nearest to both photographs from there.
 */
const OPENING = 6.29;
const RING = { inner: 4.74, outer: 5.25 } as const;
/** The barrel over the bay, whose plaster meets the outer edge of that arch; the plain back of the transverse arch before it runs out behind it. */
const BARREL = OPENING + BAND + 0.01;
const STEPS = 30;
const round = (r: number): V2 => [r, r];

/**
 * Plaster: the barrel, from the transverse arch's stone to behind the wall's arch, and the reveal of the recess. The barrel is the underside of a block of
 * masonry, as the vaults beside it are (./hall-vaults.ts), up to just under the roof, with a curb on it that meets the slab round the dome.
 */
const barrel = lazy(() => {
  const b = new MeshBuilder();
  const [half, top, foot] = [NAVE_HALF + PIER.depth + 0.02, 8.4, -PLINTH];
  const r = BARREL;
  plate(b, [[-half, foot], [-r, foot], ...arc(0, 0, r, r, Math.PI, 0, STEPS), [r, foot], [half, foot], [half, top], [-half, top]], [], SHELL, along(END_BAY.arch) + 0.06, false);
  b.box([-half, top - 0.1, along(END_BAY.arch) - 0.03], [half, 9.55, along(END_BAY.arch) + 0.05]);
  archRing(b, round(OPENING - 0.02), round(OPENING + 0.02), RECESS - 0.02, -0.04, STEPS, true, PLINTH);
  return b.build();
});

/** The ring's section as (out from its inner line, forward of the recess's back): a carved ovolo outside, a fascia, small beads and a rounded edge (P2). */
const RING_FACE: readonly V2[] = [
  [0.51, -0.02], [0.51, 0.15], [0.495, 0.155], [0.485, 0.143], [0.375, 0.095], [0.37, 0.085], [0.345, 0.085], [0.338, 0.068],
  [0.182, 0.068], [0.176, 0.08], [0.144, 0.079], [0.138, 0.06], [0.05, 0.055], [0.015, 0.04], [0, 0.01], [0, -0.05],
];
/** Where ./hall-finish.ts finds the ring's carving and beads. */
const ringV = faceV([[0, 0], [0.138, 0.38], [0.182, 0.456], [0.338, 0.78], [0.375, ARCH_FACE.carved[0]], [0.485, ARCH_FACE.carved[1]], [0.52, 1.06]]);

/** The arch on the end wall and the ring inside it, and under them the wall's piers and the lintels beside them. */
const stone = lazy(() => {
  const b = new MeshBuilder();
  archSweep(b, { points: [[1.08, SHELL], ...archivolt(0).slice(1), [0, SHELL]], closed: false }, { inner: round(OPENING), outer: round(OPENING + BAND) }, BAND, STEPS, { stilt: PLINTH });
  const w = RING.outer - RING.inner;
  const ring: ArchLines = { inner: round(RING.inner), outer: round(RING.outer) };
  archSweep(b, { points: RING_FACE.map(([d, z]): V2 => [d, RECESS + z]), closed: true }, ring, w, STEPS, { stones: 31, v: ringV, stilt: PLINTH });
  const plain = b.vertexCount;
  // Beside the arch's opening the end wall stands forward as a pier, under an impost in line with the others.
  const low = (profile: readonly V2[]): V2[] => profile.map(([d, y]) => [d, y - SPRING]);
  const post = low([...BASE_PROFILE.map(([d, y]): V2 => [d, SECOND + y]), ...IMPOST_PROFILE]);
  const dentils = [...IMPOST_DENTILS.slice(0, 4), IMPOST_DENTILS[4] - SPRING, IMPOST_DENTILS[5] - SPRING] as unknown as typeof IMPOST_DENTILS;
  // Along the nave's wall line the impost's cornice runs on from the pier to that wall, a lintel over the way to the side balcony. Its face lies 4 mm proud of
  // the pier's, whose mouldings it meets.
  const [near, far, foot] = [NAVE_HALF - 0.004, NAVE_HALF + PIER.depth, 13.3];
  const lintel = { points: low([[near - far, foot], [IMPOST_BAND, foot], ...IMPOST_PROFILE.filter(([, y]) => y > foot), [near - far, IMPOST_TOP]]), closed: true };
  for (const s of [-1, 1]) {
    const [x0, x1] = [s * (OPENING + 0.02), s * (NAVE_HALF + 0.2)].sort((p, q) => p - q) as [number, number];
    against(b, x0, x1, 0, post, SHELL);
    blocks(b, [[x0, 0], [x1, 0]], false, ...dentils);
    const ends = [along(HALL_X) + 0.01, along(END_BAY.arch + PIER.arm) + 0.02];
    const path = (s > 0 ? ends : [...ends].reverse()).map((z): V2 => [s * near, z]);
    sweepInto(b, lintel, path.map(([x, z]) => [x, 0, z] as const));
    blocks(b, path, false, ...dentils);
  }
  return dressed(b, plain);
});

const surround = lazy(() => {
  const b = new MeshBuilder();
  archRing(b, round(RING.outer - 0.06), round(OPENING + 0.04), SHELL, RECESS, STEPS, false, PLINTH);
  return b.build();
});
const field = lazy(() => {
  const b = new MeshBuilder();
  archFill(b, RING.inner + 0.06, PLINTH, SHELL, RECESS - 0.03, STEPS);
  return b.build();
});

/** The cases across the balcony, and a small white floodlight on a stem at each end of their cornice, which looks up the arch's reveal (P1, P2). Local x runs along the front, so the lettering reads from the nave. */
const cases = lazy(() => {
  const f = caseFront({ ...END_CASES, plane: along(END_BAY.cases), back: SHELL, named: true, cloth: new THREE.Color(1, 1, 1).multiplyScalar(0.07) });
  for (const s of [-1, 1]) {
    const place = new THREE.Matrix4().makeTranslation(s * FLOODS.out, FLOODS.y - SECOND, along(FLOODS.x));
    const mark = f.vertexCount;
    f.plain('#e8e6e0', { rough: 0.5 }, (b) => { b.box([-0.065, -0.05, -0.04], [0.065, 0.06, 0.05]); });
    f.glow('#fff3e2', 0.3, (b) => { b.box([-0.05, -0.035, -0.045], [0.05, 0.045, -0.03]); });
    f.move(mark, place.clone().multiply(new THREE.Matrix4().makeRotationX(0.6)));
    const stem = f.vertexCount;
    f.plain('#e8e6e0', { rough: 0.5 }, (b) => { b.box([-0.012, SECOND + END_CASES.top - 0.01 - FLOODS.y, -0.012], [0.012, 0, 0.012]); });
    f.move(stem, place);
  }
  return f.build();
});

function ends(kit: Kit): void {
  for (const s of [-1, 1]) {
    const m = (y: number): THREE.Matrix4 => at(s * FACE, y, NAVE_MID_Z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    kit.add(barrel(), hall.salmon, m(SPRING));
    kit.add(stone(), hall.arch, m(SPRING));
    kit.add(surround(), hall.terracottaDark, m(SPRING));
    kit.add(field(), hall.terracotta, m(SPRING));
    kit.add(cases(), print, m(SECOND));
  }
}

export const endSteps: readonly StepDef[] = [
  {
    id: 'great-hall-end-vaults',
    chapter: 'hunt-1902',
    year: '1902',
    title: 'Close the end bays with arched lunettes',
    detail: 'At each end of the hall a plaster barrel and a second stone arch stand behind the last transverse arch, round a terracotta lunette, over a row of lit cases on the balcony.',
    build: ends,
  },
];
