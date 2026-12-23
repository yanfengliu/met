/**
 * What the Grand Staircase's columns carry (1902; P3, interior-images.md #9 and #83 at native size): an architrave of two fasciae with a twisted leaf
 * moulding between them, along both colonnades; and round all four sides a plain frieze, a row of dentils and one of scrolled modillions under a corona and
 * its cyma, all painted a warm white. Behind the cornice, whose top hides the lamps, a plain half round vault springs from the walls' planes: broad bands
 * across it over the coupled columns and at its ends, a thin sunk line along each side, an upright lunette at either end.
 * Heights over the second floor, in ./stair-dims.ts; the world's frame.
 */
import * as THREE from 'three';

import type { MeshBuilder} from '../lib/index.js';
import { ProfilePen, type V2, type V3 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { SECOND, STAIR_EAST_Z, STAIR_WEST_Z } from './dims.js';
import { archFill, archRing, archSweep, blocks, CLEAN, dust, Painted } from './hall-build.js';
import { at } from './shapes.js';
import { ARCADE, MID_Z, ORDER, VAULT } from './stair-dims.js';

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const F = ORDER.face;
/** How far the entablature runs back over the piers. */
const BACK = -(ARCADE.face - F) - 0.05;

/** Clockwise seen from above, so that a profile's projection points into the room: west to east along the north side first. At the ends the frieze lies a coat of plaster proud of the stone. */
const LOOP: readonly V2[] = [[F, STAIR_WEST_Z + 0.012], [F, STAIR_EAST_Z - 0.012], [-F, STAIR_EAST_Z - 0.012], [-F, STAIR_WEST_Z + 0.012]];

const lift = (points: readonly V2[]): V2[] => points.map(([d, y]): V2 => [d, y + SECOND]);

/** The architrave's section, on the frieze's face at d = 0. */
const architrave: readonly V2[] = lift([[BACK, ORDER.foot], [-0.03, ORDER.foot], [-0.03, 6.18], [-0.018, 6.185], [-0.018, 6.215], [-0.006, 6.22], [-0.006, 6.325], [0.012, 6.33], [0.022, 6.352], [0.03, 6.365], [0.03, 6.385], [0, ORDER.frieze + 0.01], [BACK, ORDER.frieze + 0.01]]);
/** The frieze and the cornice; dentils and modillions stand on its set-back bands. */
const cornice: readonly V2[] = lift(new ProfilePen(BACK, ORDER.frieze).to(0, ORDER.frieze).to(0, ORDER.bed).to(0.012, ORDER.bed).cyma(0.038, 0.045, 'reversa', 3).to(0.055, ORDER.dentil - 0.005)
  .to(0.055, ORDER.modillion - 0.012).to(0.15, ORDER.modillion - 0.01).to(0.15, ORDER.corona).to(0.455, ORDER.corona).to(0.455, ORDER.corona + 0.115).to(0.468, ORDER.corona + 0.12).to(0.468, ORDER.corona + 0.135)
  .cyma(0.1, 0.13, 'recta', 5).to(ORDER.out, ORDER.top - 0.01).to(ORDER.out, ORDER.top + 0.03).to(BACK, ORDER.top + 0.03).open().points);

/** A modillion seen from its side as (out, up) from its foot in the band to its cap: a roll at its tip and a longer one at the band, like a console laid flat. */
const MODILLION: readonly V2[] = [[-0.01, -0.17], [0.06, -0.176], [0.15, -0.093], [0.225, -0.112], [0.28, -0.078], [0.28, -0.032], [-0.01, -0.032]];

function modillion(b: MeshBuilder, m: THREE.Matrix4): void {
  const mark = b.vertexCount;
  const w = 0.088;
  const [Y, Z] = [V(0, 1, 0), V(0, 0, 1)];
  b.planar(MODILLION.map(([z, y]) => [-z, y] as const).reverse(), [], V(w, 0, 0), Z.clone().negate(), Y);
  b.planar(MODILLION, [], V(-w, 0, 0), Z, Y);
  // All round but its back, which the band closes.
  b.grid(MODILLION.map(([z, y]) => [V(w, y, z), V(-w, y, z)]).reverse());
  b.box([-w - 0.02, -0.033, -0.01], [w + 0.02, 0.004, 0.302], ['-z']);
  b.transform(mark, m);
}

/** Even places along one side of the loop, the way they face, and how many. */
function along(pitch: number, inset: number, place: (m: THREE.Matrix4) => void): void {
  LOOP.forEach(([x, z], i) => {
    const [u, w] = LOOP[(i + 1) % 4] ?? [x, z];
    const length = Math.hypot(u - x, w - z) - 2 * inset;
    const n = Math.round(length / pitch);
    const turn = -Math.atan2(w - z, u - x);
    for (let k = 0; k < n; k++) {
      const t = (inset + ((k + 0.5) * length) / n) / (length + 2 * inset);
      place(at(x + (u - x) * t, 0, z + (w - z) * t, turn));
    }
  });
}

/** The entablature round the room (`stair.paint`). */
export function entablature(): THREE.BufferGeometry {
  const p = new Painted();
  p.paint(CLEAN, (b) => {
    for (const [from, to] of [[LOOP[0], LOOP[1]], [LOOP[2], LOOP[3]]] as const) {
      if (from !== undefined && to !== undefined) sweepInto(b, { points: architrave, closed: true }, [[from[0], 0, from[1]], [to[0], 0, to[1]]]);
    }
    sweepInto(b, { points: cornice, closed: true }, LOOP.map(([x, z]): V3 => [x, 0, z]), { closed: true });
  });
  // The twisted leaf between the two fasciae: short slanting lozenges, their hollows dark.
  p.paint(dust(0.62), (b) => {
    for (const s of [-1, 1]) b.box([Math.min(s * (F + 0.012), s * (F + 0.03)), SECOND + 6.186, STAIR_WEST_Z], [Math.max(s * (F + 0.012), s * (F + 0.03)), SECOND + 6.214, STAIR_EAST_Z]);
  });
  p.paint(dust(0.5), (b) => { sweepInto(b, { points: lift([[0.05, ORDER.dentil + 0.004], [0.062, ORDER.dentil + 0.004], [0.062, ORDER.modillion - 0.016], [0.05, ORDER.modillion - 0.016]]), closed: true }, LOOP.map(([x, z]): V3 => [x, 0, z]), { closed: true }); });
  p.paint(CLEAN, (b) => { blocks(b, LOOP.map(([x, z]): V2 => [x, z]), true, 0.118, 0.07, 0.05, 0.138, SECOND + ORDER.dentil, SECOND + ORDER.modillion - 0.01); });
  p.paint(CLEAN, (b) => { along(0.385, 0.3, (m) => { modillion(b, m.multiply(at(0, SECOND + ORDER.corona, 0.145))); }); });
  return p.build();
}

const R = VAULT.half;
/** The vault, its bands and its lunettes are cut at the same angles, so that they lie even on one another all the way round. */
const SEGMENTS = 36;
/** The vault's shell, the bands across it, its lunettes and the sunk lines (`stair.paint`), about the room's middle; y over the springing. */
export function vault(): THREE.BufferGeometry {
  const p = new Painted();
  const [z0, z1] = [STAIR_WEST_Z - MID_Z - 0.3, STAIR_EAST_Z - MID_Z + 0.3];
  p.paint(CLEAN, (b) => { archRing(b, [R, R], [R + 0.28, R + 0.28], z0, z1, SEGMENTS); });
  // A band is two broad steps with a small moulding at each edge.
  const band = (w: number): V2[] => [
    [0.09, -w], [0.09, w], [0.05, w], [0.03, w - 0.05], [0.03, w - 0.26], [0, w - 0.31], [0, -w + 0.31], [0.03, -w + 0.26], [0.03, -w + 0.05], [0.05, -w],
  ];
  p.paint(CLEAN, (b) => {
    for (const s of [-1, 1]) {
      for (const [z, w] of [[VAULT.ribs[0], 0.62], [VAULT.ribs[1], 0.33]] as const) {
        const mark = b.vertexCount;
        archSweep(b, { points: band(w), closed: true }, { inner: [R - 0.06, R - 0.06], outer: [R + 0.03, R + 0.03] }, 0.09, SEGMENTS);
        b.transform(mark, at(0, 0, s * z));
      }
      const mark = b.vertexCount;
      archFill(b, R + 0.05, R + 0.05, -0.3, 0, SEGMENTS);
      b.transform(mark, at(0, 0, s < 0 ? STAIR_WEST_Z - MID_Z : STAIR_EAST_Z - MID_Z, s < 0 ? 0 : Math.PI));
    }
  });
  // The line along each side between the bands: a slot a finger wide.
  p.paint(dust(0.4), (b) => {
    for (const s of [-1, 1]) {
      const [a0, a1] = [0.39, 0.398];
      const q = (a: number, r: number, z: number): THREE.Vector3 => V(s * r * Math.cos(a), r * Math.sin(a), z);
      for (const [from, to] of [[-11.9, -7.1], [-5.5, 5.5], [7.1, 11.9]] as const) {
        const section = [[a0, R - 0.003], [a1, R - 0.003], [a1, R + 0.02], [a0, R + 0.02]] as const;
        const ends = [from, to].map((z) => section.map(([a, r]) => q(a, r, z))) as [THREE.Vector3[], THREE.Vector3[]];
        const put = (points: THREE.Vector3[]): void => { b.polygon(s > 0 ? points.reverse() : points); };
        section.forEach((_, i) => {
          const n = (i + 1) % 4;
          const [p0, p1, p2, p3] = [ends[0][i], ends[0][n], ends[1][n], ends[1][i]];
          if (p0 && p1 && p2 && p3) put([p0, p1, p2, p3]);
        });
        put([...ends[0]].reverse());
        put([...ends[1]]);
      }
    }
  });
  return p.build();
}
