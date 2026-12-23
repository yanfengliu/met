/**
 * The Great Hall's end bays over the balcony, one at each end of the nave (P1 and P2, both rectified to the end wall): a salmon plaster barrel as wide as
 * the nave behind the last transverse arch, a broad moulded arch of stone on the end wall right under it, on imposts in line with the piers', and inside
 * that arch a shallow recess of dark terracotta with a moulded ring round a lighter field. Before it a bronze case front runs across the balcony: a sign
 * over eight lit cases, under a cornice as high as the arches spring.
 */
import * as THREE from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { MeshBuilder, ProfilePen, type V2 } from '../lib/index.js';
import { latheInto, sweepInto } from '../lib/sweep.js';
import { HALL_X, NAVE_MID_Z, SECOND } from './dims.js';
import { against, arc, archFill, archRing, archSweep, blocks, lazy, plate, type ArchLines } from './hall-build.js';
import { END_BAY, NAVE_HALF, PIER, SIDES, SPRING } from './hall-dims.js';
import { ARCH_FACE } from './hall-finish.js';
import { hall } from './hall-materials.js';
import { IMPOST_DENTILS, IMPOST_PROFILE } from './hall-piers.js';
import { LEAVES, SCROLLS, type Cell } from './hall-pictures.js';
import { BAND, Fittings, LIT_BACK, print } from './hall-print.js';
import { FLOODS } from './lamps.js';
import { at } from './shapes.js';

/** Both ends are one shape, drawn for the north end looking south into the nave: local +Z is toward the nave, z = 0 the wall that carries the arch. */
const FACE = END_BAY.wall;
const along = (x: number): number => FACE - x;
const SHELL = along(HALL_X) + 0.005;
const RECESS = along(END_BAY.recess);

/** The arches here are round on a centre this far over the imposts (P1, P2): drawn from the imposts as half ellipses, that much taller than wide. */
const STILT = 0.43;
const line = (r: number): V2 => [r, r + STILT];
/** The arch's opening, the ring's two lines, and the steps round them all, the same for each so that their edges meet. */
const OPENING = 7.2;
const RING = { inner: 5.37, outer: 5.93 } as const;
const STEPS = 32;

/**
 * Salmon plaster: the barrel, from the transverse arch's stone to behind the wall's arch, and the reveal of the recess. The barrel is the underside of a
 * block of masonry, as the vaults beside it are (./hall-vaults.ts), up to just under the roof, with a curb on it that meets the slab round the dome.
 */
const barrel = lazy(() => {
  const b = new MeshBuilder();
  const [half, top] = [9, 9.28];
  const [r, high] = line(NAVE_HALF);
  plate(b, [[-half, 0], ...arc(0, 0, r, high, Math.PI, 0, STEPS), [half, 0], [half, top], [-half, top]], [], SHELL, along(END_BAY.arch) + 0.06, false);
  b.box([-half, top - 0.1, along(END_BAY.arch) - 0.03], [half, 9.56, along(END_BAY.arch) + 0.05]);
  archRing(b, line(OPENING - 0.02), line(OPENING + 0.02), RECESS - 0.02, -0.04, STEPS);
  return b.build();
});

/**
 * The arch on the end wall, from its inner edge out (P2): two narrow bands and a broad one of jointed stones, each a step nearer the nave, with fillets
 * between them, and a carved moulding under the barrel. ./hall-finish.ts draws the joints and the carving where v says. Its back is open on the wall.
 */
const stoneArch = lazy(() => {
  const b = new MeshBuilder();
  const w = NAVE_HALF + 0.01 - OPENING;
  const [c0, c1] = [w - 0.17, w - 0.03];
  const points: V2[] = [
    [w, SHELL], [w, 0.17], [c1, 0.175], [c0, 0.075], [c0 - 0.015, 0.05], [c0 - 0.03, 0.068], [c0 - 0.055, 0.068], [c0 - 0.07, 0.045], [c0 - 0.1, 0.045], [c0 - 0.115, 0.02],
    [0.42, 0.02], [0.405, 0.036], [0.375, 0.036], [0.36, 0], [0.19, 0], [0.175, 0.014], [0.15, 0.014], [0.135, -0.02], [0.03, -0.02], [0, -0.05], [0, SHELL],
  ];
  const [v0, v1] = ARCH_FACE.carved;
  const v = (d: number): number => (d >= c0 ? v0 + ((d - c0) / (c1 - c0)) * (v1 - v0) : d > 0.4 && d < c0 - 0.11 ? ARCH_FACE.plainTo - 0.2 : ARCH_FACE.plainTo + 0.01);
  archSweep(b, { points, closed: false }, { inner: line(OPENING), outer: line(OPENING + w) }, w, STEPS, { stones: 55, v });
  return b.build();
});

const surround = lazy(() => {
  const b = new MeshBuilder();
  archRing(b, line(RING.outer - 0.06), line(OPENING + 0.04), SHELL, RECESS, STEPS, false);
  return b.build();
});
const field = lazy(() => {
  const b = new MeshBuilder();
  archFill(b, RING.inner + 0.06, RING.inner + 0.06 + STILT, SHELL, RECESS - 0.03, STEPS);
  return b.build();
});

/** The case front's extent across the balcony and its plane, and the heights over the balcony's floor of its panes, its sign's top and its cornice's (P1, P2). */
const CASE = { half: 6.87, plane: along(END_BAY.cases), deep: 0.46, pane: [1.1, 2.56], sign: 3.04, top: 3.34, count: 8, lit: 6.45 } as const;

const stonework = lazy(() => {
  const b = new MeshBuilder();
  // The ring stands on the recess's back, its own back in the wall: a rounded edge, a hollow and two fillets either side of a flat band (P2).
  const w = RING.outer - RING.inner;
  const ring: ArchLines = { inner: line(RING.inner), outer: line(RING.outer) };
  const face: V2[] = [[w, -0.02], [w, 0.06], [w - 0.03, 0.085], [w - 0.11, 0.1], [w - 0.15, 0.13], [0.27, 0.13], [0.25, 0.11], [0.14, 0.11], [0.12, 0.085], [0.035, 0.075], [0, 0.04], [0, -0.05]];
  archSweep(b, { points: face.map(([d, z]): V2 => [d, RECESS + z]), closed: true }, ring, w, STEPS);
  b.transform(0, new THREE.Matrix4().makeTranslation(0, SPRING, 0));
  // Beside the arch's opening the end wall stands forward as a pier, under an impost in line with the others.
  const post: V2[] = [[0.05, SECOND], [0.05, SECOND + 0.3], [0.03, SECOND + 0.34], [0, SECOND + 0.36], ...IMPOST_PROFILE];
  // Along the nave's wall line the impost's cornice runs on from the pier to that wall, a lintel over the way to the side balcony. Behind the barrel's
  // foot stands the wall between it and the ceilings beside it. The lintel's face lies 4 mm proud of the pier's, whose mouldings it meets.
  const head = IMPOST_PROFILE.filter(([, y]) => y > 13.3);
  const near = NAVE_HALF - 0.004;
  const far = NAVE_HALF + PIER.depth;
  const lintel = { points: [[near - far, 13.3], [0, 13.3], ...head, [near - far, SPRING]] as V2[], closed: true };
  for (const s of [-1, 1]) {
    const [x0, x1] = [s * (OPENING + 0.02), s * (NAVE_HALF + 0.2)].sort((p, q) => p - q) as [number, number];
    against(b, x0, x1, 0, post, SHELL);
    blocks(b, [[x0, 0], [x1, 0]], false, ...IMPOST_DENTILS);
    const ends = [along(HALL_X) + 0.01, along(END_BAY.arch + PIER.arm) + 0.02];
    const path = (s > 0 ? ends : [...ends].reverse()).map((z): V2 => [s * near, z]);
    sweepInto(b, lintel, path.map(([x, z]) => [x, 0, z] as const));
    blocks(b, path, false, ...IMPOST_DENTILS);
    const x = [s * (NAVE_HALF + 0.56), s * far].sort((p, q) => p - q);
    b.box([x[0] ?? 0, SPRING - 0.02, along(HALL_X) + 0.01], [x[1] ?? 0, SPRING + 2.7, along(END_BAY.arch - PIER.nave)]);
  }
  return b.build();
});

/** The ceilings over the corners beside the end bays. */
const corners = lazy(() => {
  const b = new MeshBuilder();
  for (const side of SIDES) {
    for (const s of [-1, 1]) {
      const x = [s * (END_BAY.arch - PIER.nave), s * HALL_X].sort((p, q) => p - q);
      const z = [side.z + side.out * PIER.depth, side.back].sort((p, q) => p - q);
      b.box([x[0] ?? 0, SPRING + 2.42, z[0] ?? 0], [x[1] ?? 0, SPRING + 2.7, z[1] ?? 0]);
    }
  }
  return b.build();
});

/** The case front's bronze, a dark brown worn to a dull shine (P1, P2: under half the light of the stone beside it), and what its edges catch. */
const BRONZE = '#6a553a';
const PAINT = { rough: 0.55 };
const EDGE = '#8a6f49';
const GLAZED = { rough: 0.22 };
const height = (h: number): number => SECOND + h;

/**
 * The case front: a frame round eight panes in one plane, with a bead round the panes and a moulded cornice, the sign's gilt letters over the panes, the
 * panes' lit backs, and what stands before them. Local x runs along the front, so the lettering reads from the nave.
 */
const caseFront = lazy(() => {
  const f = new Fittings();
  const { half, lit, count, pane, sign, top, plane: z, deep } = CASE;
  const pitch = (2 * lit) / count;
  f.plain(BRONZE, PAINT, (b) => {
    b.box([-half, height(0), SHELL], [half, height(pane[0]), z]);
    for (const s of [-1, 1]) b.box([s > 0 ? lit : -half, height(pane[0]), SHELL], [s > 0 ? half : -lit, height(pane[1]), z]);
    for (let k = 1; k < count; k++) b.box([-lit + pitch * k - 0.018, height(pane[0]), z - 0.05], [-lit + pitch * k + 0.018, height(pane[1]), z - 0.01]);
    // The sign and the cornice over it, returned along both ends.
    against(b, -half, half, z, new ProfilePen(0, height(pane[1])).to(0, height(sign)).to(0.03, height(sign) + 0.012).to(0.03, height(sign) + 0.05).cyma(0.07, 0.09, 'recta', 3).to(0.115, height(sign) + 0.15)
      .to(0.115, height(sign) + 0.2).to(0.15, height(sign) + 0.215).to(0.15, height(top) - 0.02).to(0.135, height(top)).open().points, SHELL);
    // A skirting and a sill, to be read from the balcony. They stand on the front's face, as its other fittings do.
    b.box([-half, height(0), z], [half, height(0.12), z + 0.02], ['-z']);
    b.box([-half, height(pane[0]) - 0.05, z], [half, height(pane[0]), z + 0.035], ['-z']);
  });
  // The bead round the panes, and the fillet under the cornice: the edges that hands and cloths keep bright.
  f.plain(EDGE, { rough: 0.35 }, (b) => {
    b.box([-lit - 0.045, height(pane[1]), z], [lit + 0.045, height(pane[1]) + 0.035, z + 0.018], ['-z']);
    for (const s of [-1, 1]) b.box([s > 0 ? lit : -lit - 0.035, height(pane[0]), z], [s > 0 ? lit + 0.035 : -lit, height(pane[1]) + 0.01, z + 0.018], ['-z']);
  });
  // The letters are on a sheet as high as the sign, between the bead and the cornice, and the bronze goes on in its plane at both sides.
  const [letters, over] = [2.6, height(sign) + 0.012];
  f.board(BAND, new THREE.Matrix4().makeTranslation(0, (height(pane[1]) + over) / 2, z + 0.004), 2 * letters, over - height(pane[1]), 0.01, BRONZE, PAINT);
  f.plain(BRONZE, PAINT, (b) => { for (const s of [-1, 1]) b.box([s > 0 ? letters : -half, height(pane[1]) + 0.035, z], [s > 0 ? half : -letters, over, z + 0.004], ['-z']); });
  // The lit cloth at the back: more than twice as bright as the stone before it across the hall (P1), and dimmer than the rail from below, which sees its head (P2).
  const cloth = z - deep;
  f.board(LIT_BACK, new THREE.Matrix4().makeTranslation(0, height((pane[0] + pane[1]) / 2), cloth), 2 * lit + 0.02, pane[1] - pane[0] + 0.02, 0.025, '#cdc4b2', { rough: 0.95 }, new THREE.Color(1, 1, 1).multiplyScalar(CLOTH_LIGHT));
  // Small ceramics, two or three to a case, on blocks of pale cloth.
  const glazes = ['#9fb39a', '#e9e4d6', '#8a5a2c', '#5f7fa3', '#b98d4a', '#5c4636', '#7f9c94', '#d8c6a0'];
  for (let k = 0; k < count; k++) {
    const shapes = k % 3 === 1 ? 2 : 1 + (k % 2) * 2;
    for (let i = 0; i < shapes; i++) {
      const seed = (k * 5 + i * 3) % 8;
      const x = -lit + pitch * (k + (i + 1) / (shapes + 1));
      const stand = [0.05, 0.22, 0.12, 0.3][(k + 2 * i) % 4] ?? 0.05;
      const mark = f.vertexCount;
      f.plain('#cdc4b2', { rough: 0.95 }, (b) => { b.box([-0.13, 0, -0.1], [0.13, stand, 0.1]); });
      f.plain(glazes[seed] ?? '#e9e4d6', GLAZED, (b) => {
        const from = b.vertexCount;
        latheInto(b, vessel(seed), { segments: 14 });
        b.transform(from, new THREE.Matrix4().makeTranslation(0, stand, 0));
      });
      f.move(mark, new THREE.Matrix4().makeTranslation(x, height(pane[0]), z - 0.24));
    }
  }
  // On the cloth behind them hang what P1 shows as small dark shapes: scrolls on their silk mounts, and framed leaves.
  for (const [k, u, h, y, cell] of HANGINGS) {
    if (cell === undefined) continue;
    const [x, middle, w] = [-lit + pitch * (k + u), height(pane[0] + y), (h * cell.w) / cell.h];
    f.board(cell, new THREE.Matrix4().makeTranslation(x, middle, cloth + 0.014), w, h, 0.02, '#33271d', MATT);
    // A scroll has a rod at its foot.
    if (h > w * 1.4) f.plain('#33271d', MATT, (b) => { b.box([x - 0.56 * w, middle - h / 2 - 0.018, cloth - 0.01], [x + 0.56 * w, middle - h / 2 + 0.018, cloth + 0.032], ['-z']); });
  }
  // A small white floodlight on a stem at each end of the cornice, which looks up the arch's reveal (P1, P2).
  for (const s of [-1, 1]) {
    const place = new THREE.Matrix4().makeTranslation(s * FLOODS.out, FLOODS.y, along(FLOODS.x));
    const mark = f.vertexCount;
    f.plain('#e8e6e0', { rough: 0.5 }, (b) => { b.box([-0.065, -0.05, -0.04], [0.065, 0.06, 0.05]); });
    f.glow('#fff3e2', 0.3, (b) => { b.box([-0.05, -0.035, -0.045], [0.05, 0.045, -0.03]); });
    f.move(mark, place.clone().multiply(new THREE.Matrix4().makeRotationX(0.6)));
    const stem = f.vertexCount;
    f.plain('#e8e6e0', { rough: 0.5 }, (b) => { b.box([-0.012, height(top) - 0.01 - FLOODS.y, -0.012], [0.012, 0, 0.012]); });
    f.move(stem, place);
  }
  return f.build();
});
/** What hangs in the cases: which case and where across it, its height and the height of its middle over the case's floor, and the painting. */
const HANGINGS: readonly (readonly [number, number, number, number, Cell | undefined])[] = [
  [0, 0.3, 0.88, 0.87, SCROLLS[0]], [1, 0.5, 0.48, 0.95, LEAVES[0]], [2, 0.26, 0.86, 0.89, SCROLLS[1]], [2, 0.74, 0.86, 0.89, SCROLLS[2]], [3, 0.62, 0.46, 0.99, LEAVES[1]],
  [4, 0.5, 0.9, 0.89, SCROLLS[3]], [5, 0.3, 0.46, 0.97, LEAVES[2]], [6, 0.7, 0.88, 0.88, SCROLLS[0]], [7, 0.42, 0.48, 0.97, LEAVES[3]],
];
const MATT = { rough: 0.9 };
/** The light the cases' cloth sends out, in the scene's units, where it is brightest. */
const CLOTH_LIGHT = 0.055;

/** Half outlines of a bottle, a jar, a bowl and a dish on its foot, as (radius, height). */
const VESSELS: readonly (readonly V2[])[] = [
  [[0.05, 0], [0.078, 0.05], [0.086, 0.11], [0.078, 0.175], [0.05, 0.225], [0.027, 0.27], [0.022, 0.33], [0.027, 0.385], [0.038, 0.41], [0, 0.4]],
  [[0.06, 0], [0.092, 0.05], [0.107, 0.11], [0.1, 0.175], [0.081, 0.225], [0.062, 0.25], [0.068, 0.28], [0, 0.27]],
  [[0.045, 0], [0.042, 0.022], [0.08, 0.04], [0.115, 0.075], [0.135, 0.125], [0.127, 0.125], [0.08, 0.063], [0, 0.04]],
  [[0.055, 0], [0.028, 0.022], [0.02, 0.05], [0.024, 0.13], [0.075, 0.152], [0.14, 0.178], [0.14, 0.186], [0, 0.166]],
];
/** One of them by turns, in one of three sizes. */
function vessel(seed: number): ReturnType<ProfilePen['open']> {
  const k = 1 + 0.12 * (seed % 3);
  const pen = new ProfilePen(0, 0);
  for (const [r, y] of VESSELS[seed % VESSELS.length] ?? []) pen.to(r * k, y * k);
  return pen.open();
}

function ends(kit: Kit): void {
  kit.add(corners(), hall.tan, at(0, 0, 0));
  for (const s of [-1, 1]) {
    const m = (y: number): THREE.Matrix4 => at(s * FACE, y, NAVE_MID_Z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    kit.add(barrel(), hall.salmon, m(SPRING));
    kit.add(stoneArch(), hall.arch, m(SPRING));
    kit.add(surround(), hall.terracottaDark, m(SPRING));
    kit.add(field(), hall.terracotta, m(SPRING));
    kit.add(stonework(), hall.trim, m(0));
    kit.add(caseFront(), print, m(0));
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
