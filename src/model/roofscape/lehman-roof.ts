/**
 * What lies on the Lehman Wing's roofs, read on the architects' aerial photograph with its camera solved (docs/research/exterior.md section 7; heights are ±0.3 m):
 * a grey-brown deck, a stone curb round the foot of the ring's glass, a broad white kerb on the rim round the court, two pale terraces level with that rim over the
 * lobby's ceiling, whose outer walls stand on the coping of the link's walls, set back from its face, and the curb along their eastern edge that carries the lean-to of glass
 * along the old front of 1880. A stone gable falls from each terrace along the link's slanting wall, under the edge of the triangle of glass there. The roof slab, the outer
 * walls, the ring's walls and all the glass are roche-south/lehman.ts, lehman-ring.ts and lehman-glass.ts; every height and every corner that belongs to them is taken
 * from lehman-plan.ts. The terraces are solid down to the lobby's ceiling (roche-south/lehman-lobby.ts), since nobody sees into them.
 */
import type { StepDef } from '../../build/types.js';
import type { V3 } from '../lib/index.js';
import {
  BAND_HIGH, BAND_HIGH_Y, BAND_LOW, COURT_OCTAGON, LEAN_FOOT, LEHMAN_BAND_LOW_Y, LEHMAN_EAVE_Y, LEHMAN_INNER, LEHMAN_PARAPET_Y, LEHMAN_ROOF_Y, leanY, LOBBY_CEILING_Y, RECESS,
  ROOF_OUTLINE, TERRACE_CORNER,
} from '../roche-south/lehman-plan.js';
import { inset, type P2 } from '../roche-south/poly.js';
import { prism } from '../roche-south/shapes.js';
import { COVER } from './fabric.js';
import { roofed, type Roof } from './sheets.js';

const DECK = LEHMAN_ROOF_Y + 0.05;
const TERRACE = LEHMAN_EAVE_Y;
/** The top of the coping on the outer walls (../roche-south/lehman.ts). */
const COPING = LEHMAN_PARAPET_Y + 0.3;
/** The solid over the lobby's ceiling and its linings begins a hand's breadth clear of them. */
const UNDERSIDE = LOBBY_CEILING_Y + 0.1;
const CLEAR = 0.04;
/** Z of the terraces' eastern edge, behind the pale face over the ceiling's edge. */
const EDGE = LEAN_FOOT[0] - 0.05;
/** The curb there, and the glass's foot on it. */
const CURB = { wide: 0.2, top: LEAN_FOOT[1] - 0.06 } as const;
/** Where the terraces' outer walls stop at the wings' front. */
const WALL_END = RECESS.z0 - 0.15;

/** The northern end of the ring's glass: its head, on the outer corner of the rim, and its foot. */
const [HIGH, LOW]: readonly [P2, P2] = [BAND_HIGH[0] ?? [0, 0], BAND_LOW[0] ?? [0, 0]];
const [SIDE, BEND] = TERRACE_CORNER;
/** The triangle of glass from those two to the terrace's corner: its height over a place on the north side. */
const glassOver = (x: number, z: number): number => {
  const [ax, az, bx, bz] = [SIDE - HIGH[0], BEND - HIGH[1], LOW[0] - HIGH[0], LOW[1] - HIGH[1]];
  const [px, pz] = [x - HIGH[0], z - HIGH[1]];
  return BAND_HIGH_Y + ((LEHMAN_BAND_LOW_Y - BAND_HIGH_Y) * (ax * pz - az * px)) / (ax * bz - az * bx);
};

/** The line of the ring glass's foot, `out` metres outside it, cut short of the link's parapets. */
function ringLine(out: number): readonly P2[] {
  const k = Math.SQRT2 - 1;
  const mitre: readonly P2[] = [[1, 0], [1, -k], [k, -1], [-k, -1], [-1, -k], [-1, 0]];
  return BAND_LOW.map(([x, z], i) => [x + out * (mitre[i]?.[0] ?? 0), i === 0 || i === BAND_LOW.length - 1 ? -147.4 : z + out * (mitre[i]?.[1] ?? 0)]);
}

function terrace(roof: Roof, side: 1 | -1): void {
  const plan = (points: readonly P2[]): P2[] => points.map(([x, z]) => [side * x, z]);
  const on = ([x, z]: P2, y: number): V3 => [side * x, y, z];
  /** The corner of the link's walls, on their inner face: the walls here stand just behind it. */
  const [x, z] = LEHMAN_INNER[side > 0 ? 11 : 2] ?? [0, 0];
  const face = Math.abs(x) + CLEAR;
  const slant = Math.abs(x) + z + CLEAR * Math.SQRT2;
  // Over the ceiling: stone toward the park, pale on top.
  roof.extrude('y', plan([HIGH, [SIDE, BEND], [SIDE, EDGE], [HIGH[0] + HIGH[1] - EDGE, EDGE]]), UNDERSIDE, TERRACE, [COVER.steel, COVER.parkStone, COVER.stucco, COVER.steel], COVER.pale);
  // The wall under its outer edge, on the link's straight wall, and past it up to the lean-to's glass.
  roof.under(COVER.white, [on([face, BEND], UNDERSIDE), on([SIDE, BEND], UNDERSIDE), on([SIDE, EDGE], UNDERSIDE), on([face, EDGE], UNDERSIDE)], COPING, COVER.parkStone);
  const top = (at: number): number => leanY(at) - 0.03;
  roof.under(COVER.white, [on([face, EDGE], top(EDGE)), on([SIDE, EDGE], top(EDGE)), on([SIDE, WALL_END], top(WALL_END)), on([face, WALL_END], top(WALL_END))], COPING, COVER.parkStone);
  // The gable on the slanting wall, under the glass's edge, up to the terrace's side.
  const [ax, az, bx, bz] = [SIDE, BEND, LOW[0], LOW[1]];
  const under = ([px, pz]: P2): V3 => on([px, pz], glassOver(px, pz) - 0.06);
  const t = (slant - ax - az) / (HIGH[0] + HIGH[1] - ax - az);
  roof.under(COVER.white, [under([ax, az]), under([bx, bz]), under([slant - bz, bz]), under([ax + (HIGH[0] - ax) * t, az + (HIGH[1] - az) * t])], COPING, COVER.parkStone);
  // A pale kerb along the terrace's two outer edges, and a white coping down the gable.
  const kerb = TERRACE + 0.14;
  roof.rail(COVER.white, on([HIGH[0] - 0.02, HIGH[1] + 0.16], kerb), on([SIDE - 0.12, BEND + 0.04], kerb), 0.3, 0.14);
  roof.rail(COVER.white, on([SIDE - 0.12, BEND + 0.18], kerb), on([SIDE - 0.12, EDGE - CURB.wide], kerb), 0.22, 0.14);
  const down = (t: number): V3 => on([ax + 0.02 + (bx - ax) * t, az + 0.02 + (bz - az) * t], BAND_HIGH_Y + 0.16 + (LEHMAN_BAND_LOW_Y - BAND_HIGH_Y) * t);
  roof.rail(COVER.white, down(0.02), down(0.99), 0.3, 0.16);
}

/** The white kerb on the rim round the court, all round it but where the lean-to's curb closes it on the east. */
function rim(roof: Roof): void {
  const ring = (out: number): P2[] => inset(COURT_OCTAGON, COURT_OCTAGON.map(() => -out));
  const [from, to] = [ring(0.04), ring(0.69)];
  const end = EDGE - CURB.wide;
  // On the two sides beside the light, where their lines meet the curb.
  const cut = ([x, z]: P2): P2 => (z > end ? [Math.sign(x) * (Math.abs(x) + z - end), end] : [x, z]);
  for (let k = 0; k < from.length; k++) {
    if (k === 2) continue;
    const n = (k + 1) % from.length;
    const strip = [from[k], from[n], to[n], to[k]].flatMap((p) => (p === undefined ? [] : [cut(p)]));
    roof.extrude('y', strip, TERRACE, TERRACE + 0.12, COVER.white);
  }
}

function lehmanRoof(roof: Roof): void {
  roof.add(COVER.gravel, prism(ROOF_OUTLINE, [], LEHMAN_ROOF_Y, DECK));
  // The curb stops under the bar along the glass's foot.
  const [inner, outer] = [ringLine(0.02), ringLine(0.22)];
  for (let k = 0; k + 1 < inner.length; k += 1) {
    const [a, b, c, d] = [inner[k], inner[k + 1], outer[k + 1], outer[k]];
    if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) roof.extrude('y', [a, b, c, d], DECK, LEHMAN_BAND_LOW_Y - 0.1, COVER.parkStone, COVER.white);
  }
  terrace(roof, 1);
  terrace(roof, -1);
  rim(roof);
  roof.box(COVER.stucco, -SIDE, TERRACE, EDGE - CURB.wide, SIDE, CURB.top, EDGE, COVER.white);
  // Small things on the terraces: a hatch, two narrow dark vents, a light grey duct with a brown end, a longer one by the southern end.
  const y = TERRACE;
  roof.box(COVER.steel, 12.55, y, -142.55, 13.65, y + 0.25, -141.45, COVER.plant);
  for (const x of [10.15, -8.5]) roof.box(COVER.dark, x - 0.17, y, -141.4, x + 0.17, y + 0.25, -140.15);
  roof.box(COVER.steel, 4.9, y, -141.95, 6.3, y + 0.6, -141.05, COVER.milkGable).box(COVER.umber, 6.3, y, -141.95, 6.6, y + 0.6, -141.05).box(COVER.steel, -13.9, y, -141.9, -11.7, y + 0.6, -141.2, COVER.white);
}

export const lehmanRoofStep: StepDef = {
  id: 'lehman-roof-cover',
  chapter: 'roche-south-1990',
  year: '1990',
  title: 'Lehman Wing roofs: deck and terraces',
  detail: 'A grey-brown deck, and two pale terraces level with the court’s rim over the lobby along the old front of 1880.',
  build(kit) {
    roofed(kit, 'lehman', lehmanRoof);
  },
};
