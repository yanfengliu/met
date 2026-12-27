/**
 * The Great Hall's eight piers: T-shaped shafts of plain coursed limestone on a moulded base, under an impost with a dentilled cornice that runs round
 * the whole plan (P1, P2). In the nave faces of the four centre piers are the gabled niches of ./hall-niche.ts.
 */
import type { Kit } from '../../build/types.js';
import { MeshBuilder, ProfilePen, type V2 } from '../lib/index.js';
import { MAIN, PIER_X, SECOND } from './dims.js';
import { arc, blocks, lazy, plate, risen } from './hall-build.js';
import { IMPOST_FOOT, IMPOST_TOP, PIER, SIDES } from './hall-dims.js';
import { hall } from './hall-materials.js';
import { aedicule, BASE_PROFILE, HALL_NICHE } from './hall-niche.js';
import { at } from './shapes.js';

const over = (h: number): number => SECOND + h;
/** How far the band between the bed moulding and the dentils stands out from the pier: hardly, so that the corona's shadow fills it (interior-images.md #154, #P1). */
export const IMPOST_BAND = 0.012;
/**
 * The impost as (projection, height): an astragal, a plain neck, a bed moulding, a band with dentils under a corona and its cyma, 1.15 m in all
 * (interior-images.md #150, #P1 and #P2: 0.34 m proud at its top).
 */
export const IMPOST_PROFILE: readonly V2[] = new ProfilePen(0, IMPOST_FOOT)
  .half(0, 0.05, 0.026, 3)
  .to(0, over(1.965)).to(0.028, over(1.965)).to(0.028, over(1.995))
  .cyma(0.065, 0.15, 'reversa', 2)
  .to(0.11, over(2.145)).to(0.11, over(2.192)).to(0.1, over(2.2)).to(IMPOST_BAND, over(2.205)).to(IMPOST_BAND, over(2.6))
  .to(0.225, over(2.6)).to(0.225, over(2.7)).to(0.24, over(2.7)).to(0.24, over(2.722))
  .cyma(0.085, 0.11, 'recta', 2)
  .to(0.34, over(2.832)).to(0.34, IMPOST_TOP)
  .open().points;
/** Its dentils, for `blocks`: 12.5 cm apart, with narrow gaps (interior-images.md #150). */
export const IMPOST_DENTILS = [0.125, 0.083, 0, 0.13, over(2.455), over(2.602)] as const;

const T_PLAN: readonly V2[] = [
  [-PIER.nave, PIER.proud], [PIER.nave, PIER.proud], [PIER.nave, 0], [PIER.arm, 0], [PIER.arm, -PIER.depth], [-PIER.arm, -PIER.depth], [-PIER.arm, 0], [-PIER.nave, 0],
];

/** The end piers' plan: their arm toward the nave is cut off behind the last transverse arch, on the side `s` of the pier (P2). */
const endPlan = (s: number): V2[] => {
  const near: V2[] = [[-PIER.nave, PIER.proud], [0, PIER.proud], [0, 0], [PIER.arm, 0], [PIER.arm, -PIER.depth], [-PIER.arm, -PIER.depth], [-PIER.arm, 0], [-PIER.nave, 0]];
  return s > 0 ? near : near.map(([x, z]): V2 => [-x, z]).reverse();
};

/** On a pier's back the passage's post (./hall-arches.ts) hides the dentils this far either side of the middle. */
const POST_HIDES = 1.5;

/** The rows of dentils round a pier's impost, on the plan given. */
function dentils(b: MeshBuilder, plan: readonly V2[]): void {
  plan.forEach((p, i) => {
    const q = plan[(i + 1) % plan.length] ?? p;
    const back = p[1] === -PIER.depth && q[1] === -PIER.depth;
    const s = Math.sign(p[0]) * POST_HIDES;
    for (const run of back ? [[p, [s, p[1]]], [[-s, q[1]], q]] as V2[][] : [[p, q]]) blocks(b, run, false, ...IMPOST_DENTILS);
  });
}
const FOOT = BASE_PROFILE.map(([d, y]): V2 => [d, MAIN + y]);

/** A centre pier, its wall line on z = 0 and the nave toward +Z, with the niche cut into its nave face (./hall-niche.ts); heights are the world's. It stands in three parts: up to the niche's floor, the niche, and over it. */
const pier = lazy(() => {
  const b = new MeshBuilder();
  const { half, sill, crown, depth } = HALL_NICHE;
  const [foot, top, face] = [MAIN + sill, MAIN + crown + 0.05, PIER.proud];
  risen(b, T_PLAN, [...FOOT, [0, foot]]);
  risen(b, [[-PIER.nave, face], [-half, face], [-half, face - depth], [half, face - depth], [half, face], ...T_PLAN.slice(1)], [[0, foot], [0, top]]);
  risen(b, T_PLAN, [[0, top], ...IMPOST_PROFILE]);
  // The stone over the niche's round head.
  const spring = MAIN + crown - half;
  plate(b, [[-half, spring], ...arc(0, spring, half, half, Math.PI, 0, 14).slice(1, -1), [half, spring], [half, top], [-half, top]], [], face - depth, face);
  dentils(b, T_PLAN);
  return b.build();
});
/** The four at the hall's corners in one, in world coordinates. */
const endPiers = lazy(() => {
  const b = new MeshBuilder();
  for (const side of SIDES) {
    for (const x of PIER_X.filter((v) => Math.abs(v) > 20)) {
      const mark = b.vertexCount;
      const plan = endPlan(-side.out * Math.sign(x));
      risen(b, plan, [...FOOT, ...IMPOST_PROFILE]);
      dentils(b, plan);
      b.transform(mark, at(x, 0, side.z, side.out > 0 ? Math.PI : 0));
    }
  }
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
