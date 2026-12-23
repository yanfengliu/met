/**
 * The Great Hall's eight piers: T-shaped shafts of plain coursed limestone on a moulded base, under an impost with a dentilled cornice that runs round
 * the whole plan (P1, P2). On the four centre piers, toward the nave, a moulded medallion hangs over a gabled niche with a shelf for flowers (P1).
 */
import * as THREE from 'three';

import type { Kit } from '../../build/types.js';
import { MeshBuilder, ProfilePen, type V2 } from '../lib/index.js';
import { latheInto } from '../lib/sweep.js';
import { MAIN, PIER_X } from './dims.js';
import { against, arc, archSweep, blocks, lazy, plate, risen } from './hall-build.js';
import { scrollConsole } from './hall-carving.js';
import { IMPOST_FOOT, PIER, SIDES, SPRING } from './hall-dims.js';
import { hall } from './hall-materials.js';
import { at } from './shapes.js';

/** The impost as (projection, height): an astragal, a plain neck, a bed moulding, a band with dentils under a corona and its cyma (P2: 1.36 m in all). */
export const IMPOST_PROFILE: readonly V2[] = new ProfilePen(0, IMPOST_FOOT)
  .half(0, 0.05, 0.028, 3)
  .to(0, 13.24).to(0.03, 13.24).to(0.03, 13.275)
  .cyma(0.07, 0.16, 'reversa', 2)
  .to(0.118, 13.435).to(0.118, 13.49).to(0.1, 13.5).to(0.1, 13.99)
  .to(0.24, 13.99).to(0.24, 14.1).to(0.256, 14.1).to(0.256, 14.125)
  .cyma(0.086, 0.145, 'recta', 2)
  .to(0.345, 14.27).to(0.345, SPRING)
  .open().points;
/** Its dentils, for `blocks`: 13 cm apart (P2). */
export const IMPOST_DENTILS = [0.13, 0.076, 0.08, 0.19, 13.815, 13.992] as const;

/** The moulded foot of the piers and of the walls between them, as (projection, height over the floor). */
export const BASE_PROFILE: readonly V2[] = new ProfilePen(0.15, 0)
  .to(0.15, 0.33).to(0.13, 0.35)
  .half(0, 0.07, 0.022, 3)
  .to(0.095, 0.42).to(0.095, 0.445)
  .cyma(-0.07, 0.1, 'reversa', 2)
  .to(0, 0.565)
  .open().points;

const T_PLAN: readonly V2[] = [
  [-PIER.nave, PIER.proud], [PIER.nave, PIER.proud], [PIER.nave, 0], [PIER.arm, 0], [PIER.arm, -PIER.depth], [-PIER.arm, -PIER.depth], [-PIER.arm, 0], [-PIER.nave, 0],
];

/** The end piers' plan: their arm toward the nave is cut off behind the last transverse arch, on the side `s` of the pier (P2). */
const endPlan = (s: number): V2[] => {
  const near: V2[] = [[-PIER.nave, PIER.proud], [0, PIER.proud], [0, 0], [PIER.arm, 0], [PIER.arm, -PIER.depth], [-PIER.arm, -PIER.depth], [-PIER.arm, 0], [-PIER.nave, 0]];
  return s > 0 ? near : near.map(([x, z]): V2 => [-x, z]).reverse();
};

/** On a pier's back the corbel under the passage's barrel (./hall-vaults.ts) hides the dentils this far either side of the middle. */
const CORBEL_HIDES = 1.35;

/** A pier on the plan given, its wall line on z = 0 and the nave toward +Z; heights are the world's. */
function pierInto(b: MeshBuilder, plan: readonly V2[]): void {
  risen(b, plan, [...BASE_PROFILE.map(([d, y]): V2 => [d, MAIN + y]), ...IMPOST_PROFILE]);
  plan.forEach((p, i) => {
    const q = plan[(i + 1) % plan.length] ?? p;
    const back = p[1] === -PIER.depth && q[1] === -PIER.depth;
    const s = Math.sign(p[0]) * CORBEL_HIDES;
    for (const run of back ? [[p, [s, p[1]]], [[-s, q[1]], q]] as V2[][] : [[p, q]]) blocks(b, run, false, ...IMPOST_DENTILS);
  });
}
const pier = lazy(() => {
  const b = new MeshBuilder();
  pierInto(b, T_PLAN);
  return b.build();
});
/** The four at the hall's corners in one, in world coordinates. */
const endPiers = lazy(() => {
  const b = new MeshBuilder();
  for (const side of SIDES) {
    for (const x of PIER_X.filter((v) => Math.abs(v) > 20)) {
      const mark = b.vertexCount;
      pierInto(b, endPlan(-side.out * Math.sign(x)));
      b.transform(mark, at(x, 0, side.z, side.out > 0 ? Math.PI : 0));
    }
  }
  return b.build();
});

/** The medallion's middle over the floor, and its radius. */
const MEDALLION = { y: 11.73 - MAIN, r: 0.95 } as const;

/** The niche in a centre pier's aedicule: the shelf the flowers stand on, the opening, and how deep it is from its front to the pier. */
export const HALL_NICHE = { width: 1.36, sill: 0.95, height: 2.68, depth: 0.42, shelf: 0.72 } as const;

/** Steps round the niche's arch. */
const ROUND_HEAD = 20;
/** Over the floor: the pilasters' heads, the cornices over them, and the gable's peak. */
const HEAD = 3.62;
const EAVES = 4.02;
const PEAK = 5.12;

/** The aedicule and the medallion of a centre pier, standing on the pier's nave face (z = 0), y from the floor. Every part is open where it stands on another. */
const aedicule = lazy(() => {
  const b = new MeshBuilder();
  const r = HALL_NICHE.width / 2;
  const crown = HALL_NICHE.sill + HALL_NICHE.height;
  const spring = crown - r;
  const front = HALL_NICHE.depth - 0.03;
  // The base carries the pilasters; between them a die carries the shelf.
  const jamb = r + 0.03;
  for (const s of [-1, 1]) {
    const [x0, x1] = s < 0 ? [-1.13, -jamb] : [jamb, 1.13];
    against(b, x0, x1, 0.4, BASE_PROFILE.map(([d, y]): V2 => [d * 0.7, y]));
    // The pilaster itself, from the base's top to its cap.
    b.box([Math.max(x0, -1.1), 0.565, -0.01], [Math.min(x1, 1.1), HEAD, 0.4], ['-z']);
    // A sunk strip on each pilaster's face, and its cap under the carved console.
    b.box([x0 + 0.07, 0.62, 0.4], [x1 - 0.07, HEAD - 0.86, 0.455], ['-z']);
    b.box([x0 + 0.03, HEAD - 0.86, 0.4], [x1 - 0.03, HEAD - 0.79, 0.485], ['-z']);
    const cx = (x0 + x1) / 2;
    scrollConsole(b, new THREE.Matrix4().makeTranslation(cx, HEAD - 0.76, 0.4), 0.3, 0.74, 0.2);
    against(b, x0 - 0.02, x1 + 0.02, 0.43, [[0, HEAD], [0, HEAD + 0.13], [0.03, HEAD + 0.15], [0.03, HEAD + 0.2], [0.07, HEAD + 0.24], [0.07, HEAD + 0.27], [0.15, HEAD + 0.29], [0.15, HEAD + 0.36], [0.19, EAVES]]);
  }
  // Between the pilasters, the wall that the niche's round head is cut in.
  const foot = 0.56;
  plate(b, [[-r, foot], [-r, spring], ...arc(0, spring, r, r, Math.PI, 0, ROUND_HEAD).slice(1, -1), [r, spring], [r, foot], [jamb, foot], [jamb, EAVES - 0.02], [-jamb, EAVES - 0.02], [-jamb, foot]], [], -0.01, front, false);
  const ringMark = b.vertexCount;
  // The moulding round the arch stands a centimetre into the opening, over the plate's own edge.
  const lip = r - 0.01;
  archSweep(b, { points: [[0.18, front - 0.01], [0.18, 0.44], [0.15, 0.455], [0.13, 0.43], [0.04, 0.42], [0, 0.4], [0, front - 0.01]], closed: false }, { inner: [lip, lip], outer: [lip + 0.18, lip + 0.18] }, 0.18, ROUND_HEAD);
  b.transform(ringMark, new THREE.Matrix4().makeTranslation(0, spring, 0));
  against(b, -r + 0.06, r - 0.06, 0.5, [[0.05, 0], [0.05, 0.3], [0, 0.34], [0, 0.82]]);
  const shelf = HALL_NICHE.sill;
  against(b, -r + 0.01, r - 0.01, HALL_NICHE.shelf - 0.05, [[-0.04, shelf - 0.16], [-0.04, shelf - 0.13], [0.02, shelf - 0.07], [0.05, shelf - 0.06], [0.05, shelf - 0.015], [0.035, shelf]]);
  // The gable: two thick plain slopes (P1 looks down on them), stepped back under their edge, over a plain field.
  const chevron = (half: number, low: number, peak: number, thick: number): V2[] => [[-half, low], [0, peak], [half, low], [half, low - thick], [half - thick * 1.25, low - thick], [0, peak - thick * 1.28], [-half + thick * 1.25, low - thick], [-half, low - thick]];
  plate(b, chevron(1.4, EAVES + 0.12, PEAK, 0.13), [], -0.01, 0.63, false);
  plate(b, chevron(1.3, EAVES + 0.03, PEAK - 0.16, 0.12), [], -0.01, 0.55, false);
  plate(b, [[-1.12, EAVES - 0.03], [0, PEAK - 0.27], [1.12, EAVES - 0.03]], [], -0.01, 0.3, false);
  // The medallion: a plain disc deep in a rounded ring.
  const mark = b.vertexCount;
  const k = MEDALLION.r;
  latheInto(b, new ProfilePen(k, -0.01).to(k, 0.05).half(-0.27 * k, 0, 0.12, 7).to(0.71 * k, 0.03).to(0.64 * k, 0.03).to(0.635 * k, 0.075).to(0.6 * k, 0.095).to(0.3 * k, 0.115).to(0, 0.12).open(), { segments: 36 });
  b.transform(mark, new THREE.Matrix4().makeTranslation(0, MEDALLION.y, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  return b.build();
});

/** The piers of both long walls, and the aedicules of the four at the centre bay's corners. */
export function piers(kit: Kit): void {
  for (const side of SIDES) {
    const turn = side.out > 0 ? Math.PI : 0;
    for (const x of PIER_X.filter((v) => Math.abs(v) < 20)) {
      kit.add(pier(), hall.wall, at(x, 0, side.z, turn));
      kit.add(aedicule(), hall.trim, at(x, MAIN, side.z - side.out * PIER.proud, turn));
    }
  }
  kit.add(endPiers(), hall.wall, at(0, 0, 0));
}
