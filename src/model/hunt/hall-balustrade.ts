/**
 * The balcony's edge, one shape for the six runs between the piers of the long walls and one for the two ends (P1, P2): an entablature with fasciae, a frieze
 * of long sunk panels between carved cartouches, dentils and a cornice; on it, a hand's breadth farther back, a balustrade of square panels, three to a group
 * between plain stiles, each pierced by eight wedges round a star, set back between dies that break forward through the base and the rail over the cartouches.
 * The grounds behind the carving are painted darker, for the dust a century leaves there and the light that no view of the hall resolves.
 */
import * as THREE from 'three';

import { ProfilePen, type V2 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { SECOND } from './dims.js';
import { blocks, CLEAN, dust, Painted, part, plate, rectPlan, risen } from './hall-build.js';
import { cartouche } from './hall-carving.js';
import { COLUMN_TOP } from './hall-dims.js';

/** Half the run between the piers, and the spacing of the dies. */
export interface EdgeRun {
  readonly half: number;
  readonly pitch: number;
}
/** The dies' width, the half die against each pier (P2 at the north end), and how far their faces lie behind the frieze (P1 along the west side, P2). */
const DIE = 0.485;
const END_DIE = 0.3;
const DIE_BACK = 0.09;
/** The stiles stand this far behind the dies' faces, the panels between them this far, and the whole balustrade is this deep. */
const SET_BACK = 0.09;
const PANEL_BACK = 0.165;
const DEPTH = 0.36;
/** The rail's top over the balcony's floor (P1 and P2 at the ends). */
export const RAIL_TOP = 0.94;
/** Heights of the panels over the balcony's floor, their thickness, their width as a share of their spacing, and half the square that their star is cut in. */
const PANEL = { foot: 0.32, head: 0.79, thick: 0.07, wide: 0.73, star: 0.175 } as const;

/** The base and the rail as (projection, height over the balcony), shared by the dies and the wall between them. */
const BASE: readonly V2[] = new ProfilePen(0.105, 0).to(0.105, 0.125).cyma(-0.05, 0.065, 'reversa', 2).to(0.05, 0.205).to(0.014, 0.225).to(0.012, PANEL.foot - 0.012).to(0, PANEL.foot).open().points;
const RAIL: readonly V2[] = new ProfilePen(0, PANEL.head).to(0.014, 0.795).to(0.014, 0.815).cyma(0.035, 0.045, 'recta', 2).to(0.052, 0.862).to(0.064, 0.866).to(0.064, 0.925).to(0.05, RAIL_TOP).open().points;

const TURNS: readonly (readonly [number, number, number, number])[] = [[1, 0, 0, 1], [0, 1, 1, 0], [0, 1, -1, 0], [1, 0, 0, -1], [-1, 0, 0, -1], [0, -1, -1, 0], [0, -1, 1, 0], [-1, 0, 0, 1]];

/** The holes round a star of eight arms, each `bar` wide, in a square of half width `half` about (x, y): eight wedges, each between an upright arm and a slanting one. */
export function starHoles(x: number, y: number, half: number, bar: number): V2[][] {
  const [near, slant] = [bar / 2, bar * 0.614];
  const wedge: readonly V2[] = [[near, near + slant], [half - slant, half], [near, half]];
  return TURNS.map(([a, c, d, e], k) => {
    const ring = wedge.map(([u, v]): V2 => [x + u * a + v * c, y + u * d + v * e]);
    // Every second one is mirrored, which turns its corners' order round.
    return k % 2 === 0 ? ring : ring.reverse();
  });
}

/** A panel `wide` from edge to edge, pierced in its middle, which is the origin: cut there, it always falls into the same triangles. */
function panel(wide: number): THREE.BufferGeometry {
  const [x, y] = [wide / 2, (PANEL.head - PANEL.foot) / 2 + 0.01];
  return part((b) => { plate(b, [[-x, -y], [x, -y], [x, y], [-x, y]], starHoles(0, 0, PANEL.star, 0.07), -PANEL_BACK - PANEL.thick, -PANEL_BACK, true, false); });
}

/**
 * The entablature as (projection from the frieze, height): two fasciae and their cap, the frieze, the bed under the dentils, the corona, and over it the
 * cornice's lip (P1, P2).
 */
const CORNICE = SECOND - 0.27;
const FRIEZE = { foot: 10.03, head: 10.44 } as const;
const entablature = new ProfilePen(-0.64, COLUMN_TOP)
  .to(0, COLUMN_TOP).to(0, 9.79).to(0.02, 9.79).to(0.02, 9.915)
  .cyma(0.04, 0.05, 'reversa', 2).to(0.075, 9.965).to(0.075, 10.0).to(0.02, 10.015).to(0, FRIEZE.foot)
  .to(0, FRIEZE.head).cyma(0.05, 0.05, 'reversa', 2).to(0.06, 10.5).to(0.06, CORNICE)
  .to(0.21, CORNICE).to(0.21, 10.835).to(0.226, 10.84).to(0.226, 10.855)
  .cyma(0.064, 0.07, 'recta', 3).to(0.3, 10.93).to(0.3, SECOND).to(-0.64, SECOND)
  .close();
/** The dentils, 8.4 cm apart (P2). */
const DENTIL = { pitch: 0.0843, wide: 0.063 } as const;

/** The three panels' openings between two dies whose near edges are `x0` and `x1`. */
function openings(x0: number, x1: number): V2[] {
  // The dies' own stiles are narrower than those between the panels.
  const pitch = (0.32 * (x1 - x0));
  const mid = (x0 + x1) / 2;
  const half = (pitch * PANEL.wide) / 2;
  return [-1, 0, 1].map((k): V2 => [mid + k * pitch - half, mid + k * pitch + half]);
}

/** The balustrade of a run, the faces of its dies on z = 0. */
function parapet(p: Painted, half: number, dies: readonly number[]): void {
  const span = half + 0.01;
  const edges = [-half + END_DIE, ...dies.flatMap((x) => [x - DIE / 2, x + DIE / 2]), half - END_DIE];
  // Straight lengths of base and rail run behind the dies' faces from pier to pier.
  const back = -DEPTH;
  const straight = (profile: readonly V2[]): V2[] => [...profile.map(([d, y]): V2 => [d - SET_BACK, y + SECOND]), [back, SECOND + (profile.at(-1)?.[1] ?? 0)], [back, SECOND + (profile[0]?.[1] ?? 0)]];
  p.paint(CLEAN, (b) => {
    for (const profile of [BASE, RAIL]) sweepInto(b, { points: straight(profile), closed: true }, [[-span, 0, 0], [span, 0, 0]]);
    const die = (x0: number, x1: number): void => {
      risen(b, rectPlan(x0, back - 0.01, x1, 0), [...BASE, ...RAIL].map(([d, y]): V2 => [d, y + SECOND]));
    };
    for (const x of dies) die(x - DIE / 2, x + DIE / 2);
    die(-half - 0.1, -half + END_DIE);
    die(half - END_DIE, half + 0.1);
    for (let k = 0; k + 1 < edges.length; k += 2) {
      const [x0, x1] = [edges[k] ?? 0, edges[k + 1] ?? 0];
      const open = openings(x0, x1);
      // The stiles, a finger into the dies, the base and the rail, and the panels a finger into them.
      const stiles = [x0 - 0.01, ...open.flat(), x1 + 0.01];
      for (let i = 0; i + 1 < stiles.length; i += 2) {
        b.box([stiles[i] ?? 0, SECOND + PANEL.foot - 0.01, back + 0.05], [stiles[i + 1] ?? 0, SECOND + PANEL.head + 0.01, -SET_BACK], i === 0 ? ['-x'] : i + 2 === stiles.length ? ['+x'] : []);
      }
      const [a, c] = open[0] ?? [0, 0];
      const cut = panel(c - a + 0.02);
      for (const [from, to] of open) b.append(cut, new THREE.Matrix4().makeTranslation((from + to) / 2, SECOND + (PANEL.foot + PANEL.head) / 2, 0));
    }
  });
}

/** A run of the edge, its middle on x = 0 and the face of its frieze on z = 0, the void toward +Z; heights are the world's. Painted (`hall.carved`). */
export function balconyEdge({ half, pitch }: EdgeRun): THREE.BufferGeometry {
  const p = new Painted();
  const span = half + 0.01;
  p.paint(CLEAN, (b) => { sweepInto(b, entablature, [[-span, 0, 0], [span, 0, 0]]); });
  // The dentils, on a ground in their shade.
  p.paint(dust(0.5), (b) => { b.box([-half, CORNICE - 0.196, 0.05], [half, CORNICE - 0.002, 0.063], ['-z']); });
  p.paint(CLEAN, (b) => { blocks(b, [[-half, 0], [half, 0]], false, DENTIL.pitch, DENTIL.wide, 0.04, 0.13, CORNICE - 0.17, CORNICE + 0.004); });

  const dies = [-1.5, -0.5, 0.5, 1.5].map((k) => k * pitch);
  p.turned(new THREE.Matrix4().makeTranslation(0, 0, -DIE_BACK), () => { parapet(p, half, dies); });

  // The frieze: cartouches under the dies, half ones at the piers, and moulded frames round the long panels between them.
  const h = FRIEZE.head - FRIEZE.foot;
  const y = (FRIEZE.foot + FRIEZE.head) / 2;
  const wide = 0.92;
  const carving = (side: -1 | 0 | 1): THREE.BufferGeometry => part((b) => { cartouche(b, wide, h * 0.98, side); });
  const whole = carving(0);
  const put = (x: number, side: -1 | 0 | 1): void => {
    const from = side > 0 ? 0 : -wide / 2;
    const to = side < 0 ? 0 : wide / 2;
    p.paint(dust(0.72), (b) => { b.box([x + from, y - h * 0.49, -0.01], [x + to, y + h * 0.49, 0.012], ['-z']); });
    p.paint(dust(0.97), (b) => { b.append(side === 0 ? whole : carving(side), new THREE.Matrix4().makeTranslation(x, y, 0.01)); });
  };
  for (const x of dies) put(x, 0);
  put(-half + 0.1, 1);
  put(half - 0.1, -1);
  const stops = [-half + 0.1, ...dies, half - 0.1];
  for (let k = 0; k + 1 < stops.length; k++) {
    const x0 = (stops[k] ?? 0) + wide / 2 + 0.09;
    const x1 = (stops[k + 1] ?? 0) - wide / 2 - 0.09;
    const [y0, y1] = [FRIEZE.foot + 0.05, FRIEZE.head - 0.04];
    const t = 0.05;
    const inner: readonly V2[] = [[x0 + t, y0 + t], [x1 - t, y0 + t], [x1 - t, y1 - t], [x0 + t, y1 - t]];
    p.paint(dust(0.75), (b) => { b.box([x0 + t, y0 + t, -0.01], [x1 - t, y1 - t, 0.002], ['-z']); });
    p.paint(CLEAN, (b) => {
      plate(b, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [inner], -0.01, 0.022, false);
      b.box([x0 + t + 0.016, y0 + t + 0.016, 0], [x1 - t - 0.016, y1 - t - 0.016, 0.014], ['-z']);
    });
  }
  return p.build();
}
