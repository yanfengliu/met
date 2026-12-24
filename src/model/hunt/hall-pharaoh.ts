/**
 * What the seated king (./hall-king.ts) sits on, and what is cut in his stone, on the nave's axis north of the desk: a low cream platform with a rail round its edge and a label on
 * either side, the plain dark base that carries his block and his feet, and the columns of signs on his pillar, on both parts of his seat's back and beside his legs. P1 shows them
 * from behind and P2 from the front right (docs/research/interior.md, The Great Hall). Metres: x to his left, y from his level (./hall-king-light.ts), z forward from his back's plane.
 */
import * as THREE from 'three';

import { MAIN, NAVE_MID_Z } from './dims.js';
import { KING } from './hall-dims.js';
import { BASE, CARD, PLATFORM } from './hall-king-lamps.js';
import { LEVEL, PLATFORM_HIGH } from './hall-king-light.js';
import { SEAT } from './hall-king-seat.js';
import { KING_STONE } from './hall-king.js';
import type { Fittings, Stuff } from './hall-print.js';
import { GROUND, LABEL, SIGNS } from './hall-signs.js';
import { at } from './shapes.js';

/** Where his own metres lie in the hall: he faces the desk, south. */
export const kingPlace = (): THREE.Matrix4 => at(KING.back, MAIN + LEVEL, NAVE_MID_Z, -Math.PI / 2);

function platform(f: Fittings): void {
  const { half: w, back, front, top, rail, thick: t } = PLATFORM;
  const foot = top - PLATFORM_HIGH;
  f.plain('#2a2621', { rough: 0.8 }, (b) => { b.box([-w + 0.02, foot, back + 0.02], [w - 0.02, foot + 0.02, front - 0.02]); });
  f.plain('#dccdaa', { rough: 0.62 }, (b) => { b.box([-w, foot + 0.015, back], [w, top, front]); });
  f.plain('#d3c7a8', { rough: 0.45, metal: true }, (b) => {
    const [x, z0, z1] = [w - PLATFORM.in, back + PLATFORM.in, front - PLATFORM.in];
    const post = (px: number, pz: number): void => { b.box([px - 0.009, top - 0.01, pz - 0.009], [px + 0.009, rail - 0.011, pz + 0.009]); };
    for (const s of [-1, 1]) {
      b.box([s * x - t, rail - 0.012, z0 - t], [s * x + t, rail, z1 + t]);
      for (let k = 0; k < 5; k++) post(s * x, z0 + ((z1 - z0) * k) / 4);
    }
    for (const z of [z0, z1]) {
      b.box([-x + t, rail - 0.012, z - t], [x - t, rail, z + t]);
      post(-0.38, z);
    }
  });
  const card: Stuff = { rough: 0.85 };
  f.plain('#ece6d6', card, (b) => { for (const [x, z] of [[0, -0.5], [1.02, 2.28], [-1.02, 2.28]] as const) b.box([x - (z < 0 ? 0.17 : 0.045), top, z - (z < 0 ? 0.03 : 0.075)], [x + (z < 0 ? 0.17 : 0.045), top + 0.008, z + (z < 0 ? 0.03 : 0.075)]); });
  // Two slanted labels stand on the rail, one to each side, for people beside it to read.
  const [across, along] = [Math.cos(CARD.lean), Math.sin(CARD.lean)];
  for (const s of [-1, 1]) {
    const [right, up, out] = [new THREE.Vector3(0, 0, -s), new THREE.Vector3(-s * across, along, 0), new THREE.Vector3(s * along, across, 0)];
    f.board(LABEL, new THREE.Matrix4().makeBasis(right, up, out).setPosition(s * CARD.x, CARD.y, CARD.z), 2 * CARD.wide, 2 * CARD.high, 0.012, '#d9d2c2', card);
  }
}

/** The polish of his stone round the signs, which are cut in boards that stand a hair proud of it. */
const SATIN: Stuff = { rough: 0.44 };
const PROUD = 0.004;

export function pharaoh(f: Fittings): void {
  const mark = f.vertexCount;
  platform(f);
  f.plain('#3d372b', { rough: 0.45 }, (b) => { b.box([-BASE.half, PLATFORM.top - 0.01, 0], [BASE.half, SEAT.foot, BASE.front]); });
  // The sheet's ground is grey, so that a cut's lit lip can show on it: the tint makes up for it.
  const tint = new THREE.Color(KING_STONE).multiplyScalar(1 / new THREE.Color().setRGB(GROUND, GROUND, GROUND, THREE.SRGBColorSpace).r);
  const sign = (cell: (typeof SIGNS)[keyof typeof SIGNS], x: number, y: number, z: number, w: number, h: number): void => {
    f.board(cell, at(x, y, z, z > 0.5 ? 0 : Math.PI), w, h, 0.008, KING_STONE, SATIN, tint);
  };
  sign(SIGNS.pillar, 0, 1.58, -PROUD, 0.352, 1.02);
  sign(SIGNS.seat, 0, 0.622, SEAT.set - PROUD, 1, 0.66);
  sign(SIGNS.left, 0.354, 1.212, -PROUD, 0.32, 0.29);
  sign(SIGNS.right, -0.354, 1.212, -PROUD, 0.32, 0.29);
  for (const s of [-1, 1]) sign(SIGNS.front, s * 0.412, 0.715, SEAT.front + PROUD, 0.15, 0.72);
  f.move(mark, kingPlace());
}
