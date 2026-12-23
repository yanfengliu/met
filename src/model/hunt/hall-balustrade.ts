/**
 * The balcony's edge, one shape for the six runs between the piers of the long walls and one for the two ends (P1, P2): an entablature with fasciae, a frieze
 * of long sunk panels between carved cartouches, dentils and a cornice; on it a balustrade of square panels, three to a group, each pierced by eight
 * wedges between crossed petals, set back between plain dies that break forward through the base and the rail. Dies and cartouches stand in line.
 * The grounds behind the carving are painted darker, for the dust a century leaves there and the light that no view of the hall resolves.
 */
import * as THREE from 'three';

import { ProfilePen, type MeshBuilder, type V2 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { BALCONY_RAIL_H, SECOND } from './dims.js';
import { blocks, CLEAN, dust, Painted, plate, rectPlan, risen } from './hall-build.js';
import { cartouche } from './hall-carving.js';
import { COLUMN_TOP } from './hall-dims.js';

/** The dies: half the run between the piers, the dies' spacing and width, and the half die against each pier. */
export interface EdgeRun {
  readonly half: number;
  readonly pitch: number;
  readonly width: number;
}
const END_DIE = 0.35;
/** The panels stand this far behind the dies' faces, and the whole balustrade is this deep. */
const SET_BACK = 0.13;
const DEPTH = 0.34;
const PANEL = { foot: 0.27, head: 0.885, thick: 0.09, gap: 0.011 } as const;

/** The base and the rail as (projection, height over the balcony), shared by the dies and the panels between them. */
const BASE: readonly V2[] = new ProfilePen(0.07, 0).to(0.07, 0.115).to(0.055, 0.13).half(0, 0.05, 0.016, 3).cyma(-0.045, 0.065, 'reversa', 2).to(0.004, 0.255).to(0, PANEL.foot).open().points;
const RAIL: readonly V2[] = new ProfilePen(0, PANEL.head).to(0.018, 0.895).to(0.018, 0.915).cyma(0.04, 0.05, 'recta', 2).to(0.07, 0.975).to(0.07, 1.03).to(0.05, BALCONY_RAIL_H).open().points;

/**
 * One of a panel's eight holes, a wedge between an upright petal and a slanting one, its outer side on a square 0.46 m wide in a panel 0.6 m high (P2 at the
 * west run, seen from below). The other seven are its turns and mirror images.
 */
const HOLE: readonly V2[] = [[0.024, 0.066], [0.168, 0.23], [0.042, 0.23]];
const TURNS: readonly (readonly [number, number, number, number])[] = [[1, 0, 0, 1], [0, 1, 1, 0], [0, 1, -1, 0], [1, 0, 0, -1], [-1, 0, 0, -1], [0, -1, -1, 0], [0, -1, 1, 0], [-1, 0, 0, 1]];

/** A panel from `x0` to `x1`, its piercing centred on `x`. */
function panel(b: MeshBuilder, x: number, x0: number, x1: number): void {
  const h = PANEL.head - PANEL.foot + 0.02;
  const y = SECOND + PANEL.foot - 0.01;
  const holes = TURNS.map(([a, c, d, e], k) => {
    const ring = HOLE.map(([u, v]): V2 => [x + u * a + v * c, y + h / 2 + u * d + v * e]);
    // Every second one is mirrored, which turns its corners' order round.
    return k % 2 === 0 ? ring : ring.reverse();
  });
  plate(b, [[x0, y], [x1, y], [x1, y + h], [x0, y + h]], holes, -SET_BACK - PANEL.thick, -SET_BACK);
}

/** The entablature as (projection from the frieze, height): two fasciae and their cap, the frieze, the bed under the dentils, the corona and its cyma. */
const CORNICE = SECOND - 0.27;
const FRIEZE = { foot: 10.03, head: 10.44 } as const;
const entablature = new ProfilePen(-0.64, COLUMN_TOP)
  .to(0, COLUMN_TOP).to(0, 9.79).to(0.02, 9.79).to(0.02, 9.915)
  .cyma(0.04, 0.05, 'reversa', 2).to(0.075, 9.965).to(0.075, 10.0).to(0.02, 10.015).to(0, FRIEZE.foot)
  .to(0, FRIEZE.head).cyma(0.05, 0.05, 'reversa', 2).to(0.06, 10.5).to(0.06, CORNICE)
  .to(0.25, CORNICE).to(0.25, 10.8).to(0.268, 10.8).to(0.268, 10.82)
  .cyma(0.08, 0.1, 'recta', 3).to(0.355, 10.92).to(0.355, SECOND).to(-0.64, SECOND)
  .close();

/** A run of the edge, its middle on x = 0 and the faces of its frieze and dies on z = 0, the void toward +Z; heights are the world's. Painted (`hall.carved`). */
export function balconyEdge(run: EdgeRun): THREE.BufferGeometry {
  const p = new Painted();
  const { half, pitch, width } = run;
  const span = half + 0.01;
  p.paint(CLEAN, (b) => { sweepInto(b, entablature, [[-span, 0, 0], [span, 0, 0]]); });
  // The dentils, on a ground in their shade.
  p.paint(dust(0.5), (b) => { b.box([-half, CORNICE - 0.196, 0.05], [half, CORNICE - 0.002, 0.063], ['-z']); });
  p.paint(CLEAN, (b) => { blocks(b, [[-half, 0], [half, 0]], false, 0.125, 0.068, 0.04, 0.14, CORNICE - 0.19, CORNICE + 0.004); });

  const dies = [-1.5, -0.5, 0.5, 1.5].map((k) => k * pitch);
  // Straight lengths of base and rail run behind the dies' faces from pier to pier.
  const back = -DEPTH;
  const straight = (profile: readonly V2[]): V2[] => [...profile.map(([d, y]): V2 => [d - SET_BACK + 0.012, y + SECOND]), [back, SECOND + (profile.at(-1)?.[1] ?? 0)], [back, SECOND + (profile[0]?.[1] ?? 0)]];
  p.paint(CLEAN, (b) => {
    for (const profile of [BASE, RAIL]) sweepInto(b, { points: straight(profile), closed: true }, [[-span, 0, 0], [span, 0, 0]]);
    const die = (x0: number, x1: number): void => {
      risen(b, rectPlan(x0, back - 0.01, x1, 0), [...BASE, ...RAIL].map(([d, y]): V2 => [d, y + SECOND]));
    };
    for (const x of dies) die(x - width / 2, x + width / 2);
    die(-half - 0.1, -half + END_DIE);
    die(half - END_DIE, half + 0.1);
  });

  // Three panels between each two dies, a hair apart round a strip that closes the gap between their edges a centimetre behind either face.
  const edges = [-half + END_DIE, ...dies.flatMap((x) => [x - width / 2, x + width / 2]), half - END_DIE];
  for (let k = 0; k + 1 < edges.length; k += 2) {
    const x0 = edges[k] ?? 0;
    const w = ((edges[k + 1] ?? 0) - x0) / 3;
    for (let i = 0; i < 3; i++) {
      // The outer two run into the dies.
      p.paint(CLEAN, (b) => { panel(b, x0 + (i + 0.5) * w, x0 + i * w + (i > 0 ? PANEL.gap / 2 : -0.01), x0 + (i + 1) * w + (i < 2 ? -PANEL.gap / 2 : 0.01)); });
      if (i > 0) p.paint(dust(0.6), (b) => { b.box([x0 + i * w - 0.016, SECOND + PANEL.foot - 0.01, -SET_BACK - PANEL.thick + 0.01], [x0 + i * w + 0.016, SECOND + PANEL.head + 0.01, -SET_BACK - 0.01]); });
    }
  }

  // The frieze: cartouches under the dies, half ones at the piers, and moulded frames round the long panels between them.
  const h = FRIEZE.head - FRIEZE.foot;
  const y = (FRIEZE.foot + FRIEZE.head) / 2;
  const wide = 0.46 * pitch;
  const put = (x: number, side: -1 | 0 | 1): void => {
    const from = side > 0 ? 0 : -wide / 2;
    const to = side < 0 ? 0 : wide / 2;
    p.paint(dust(0.42), (b) => { b.box([x + from, y - h * 0.49, -0.01], [x + to, y + h * 0.49, 0.012], ['-z']); });
    p.paint(dust(0.97), (b) => {
      const mark = b.vertexCount;
      cartouche(b, wide, h * 0.98, side);
      b.transform(mark, new THREE.Matrix4().makeTranslation(x, y, 0.01));
    });
  };
  for (const x of dies) put(x, 0);
  put(-half + 0.1, 1);
  put(half - 0.1, -1);
  const stops = [-half + 0.1, ...dies, half - 0.1];
  for (let k = 0; k + 1 < stops.length; k++) {
    const x0 = (stops[k] ?? 0) + wide / 2 + 0.05;
    const x1 = (stops[k + 1] ?? 0) - wide / 2 - 0.05;
    const [y0, y1] = [FRIEZE.foot + 0.055, FRIEZE.head - 0.045];
    const t = 0.028;
    const inner: readonly V2[] = [[x0 + t, y0 + t], [x1 - t, y0 + t], [x1 - t, y1 - t], [x0 + t, y1 - t]];
    p.paint(dust(0.86), (b) => { b.box([x0 + t, y0 + t, -0.01], [x1 - t, y1 - t, 0.003], ['-z']); });
    p.paint(CLEAN, (b) => { plate(b, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [inner], -0.01, 0.022, false); });
  }
  return p.build();
}
