/** The stonework and its inlaid surfaces. Horizontal dimensions of each
 * half-corbel and the pitch of the frieze come from the elevation. */
import { Vector3 } from 'three';

import type { V2 } from '../lib/index.js';
import { prismZ } from './shapes.js';
import { BAY, DEPTH, HALF, type Inlay, shell } from './loggia-parts.js';

function dentil(b: Inlay, x: number, y: number, z: number, size: number): void {
  const rows: Vector3[][] = [];
  const step = (w: number, h: number): void => {
    const l = Math.max(-HALF, x - w * size), r = Math.min(HALF, x + w * size);
    const t = y + h * size, a = z + w * size * 1.41, d = z - .012;
    rows.push([new Vector3(l, t, a), new Vector3(r, t, a), new Vector3(r, t, d), new Vector3(l, t, d)]);
  };
  step(.024, .002);
  for (let j = 0; j < 4; j++) {
    const w = .025 + .02 * j, h = .061 * (j + 1);
    step(w, h - .008);
    step(w + .019, h);
  }
  step(.105, .278);
  shell(b, rows);
}

function frieze(stone: Inlay, glass: Inlay): void {
  stone.finish(0xccbda9);
  stone.box([-HALF, 5.727, -.564], [HALF, 6.397, .011]);
  stone.finish(0xe9dcca);
  stone.box([-HALF, 6.387, .011], [HALF, 6.401, .15]);
  stone.box([-HALF, 5.719, .011], [HALF, 5.738, .063]);
  const spacing = HALF * 2 / 21;
  for (let i = 0; i <= 21; i++) {
    const x = -HALF + i * spacing;
    stone.finish(0xdaceba, (p, n, c) => {
      c.multiplyScalar(.79 + .21 * Math.min(1, (p.y - 6.11) / .26));
      if (n.z > .5) return [(870 + (p.x - x) * 1000) / 2048, (475 + (6.388 - p.y) * 1000) / 1280];
      return undefined;
    });
    dentil(stone, x, 6.11, -.008, 1);
    if (i === 21) continue;
    glass.finish(0xffffff, (p, n) => n.z > .99
      ? [(1040 + (p.x - x) * 690) / 2048, (14 + (6.393 - p.y) * 730) / 1280] : undefined);
    glass.box([x, 6.104, .011], [x + spacing, 6.387, .017]);
  }
  // Four panels of nineteen columns. Keep the four-tile sequence
  // (wreath, shard, quatrefoil, shard) in phase across all three joints.
  for (let i = 0; i < 4; i++) {
    const a = -HALF + i * HALF / 2;
    const offset = (i * 19) % 4;
    glass.finish(0xffffff, (p, n, c) => {
      c.multiplyScalar(1 + .053 * Math.sin(28 * p.x + 18 * p.y));
      return n.z > .99 ? [(6 + (offset + (p.x - a) * 38 / HALF) * 45) / 2048, (8 + (6.104 - p.y) * 573) / 1280] : undefined;
    });
    glass.box([a, 5.738, .011], [a + HALF / 2, 6.104, .043]);
  }
}

// Successive setbacks visible under the frieze. Small ledges separate
// the gliding upper curve, fluted lower shell and pendant stepped point.
const UNDER: readonly V2[] = [
  [.347, 4.93], [.347, 4.953], [.378, 4.958], [.378, 4.995], [.405, 5],
  [.405, 5.036], [.438, 5.041], [.438, 5.078], [.461, 5.084], [.461, 5.115],
  [.493, 5.123], [.493, 5.146], [.531, 5.151], [.557, 5.162], [.598, 5.185],
  [.625, 5.219], [.647, 5.27], [.657, 5.325], [.68, 5.332], [.68, 5.351],
  [.706, 5.359], [.706, 5.381], [.753, 5.391], [.784, 5.404], [.823, 5.435],
  [.847, 5.474], [.865, 5.538], [.884, 5.579], [.916, 5.617], [.948, 5.631],
  [.948, 5.685], [.973, 5.693], [.973, 5.719],
];

function bracket(stone: Inlay, glass: Inlay, x: number, side: number): void {
  const here = (dx: number): number => x + side * dx;
  const short = side * x > 3;
  const cheek = short ? [[side * HALF, 4.93], [side * HALF, 5.719]] as const
    : UNDER.map(([dx, y]) => [here(dx), y] as const);
  const body: V2[] = [[x, 4.93], ...cheek, [x, 5.719]];
  stone.finish(0xdac9b4, (_, n, c) => {
    if (n.y < -.1) c.multiplyScalar(.92);
    return undefined;
  });
  stone.append(prismZ(body, -.556, .013));

  const face: V2[] = short ? body : [
    [x, 4.93], [here(.347), 4.93], [here(.347), 5.367],
    [here(.702), 5.367], [here(.702), 5.719], [x, 5.719],
  ];
  glass.finish(0xffffff, (p, n, c) => {
    if (n.z > .98) return [(10 + Math.abs(p.x - x) * 1000) / 2048, (318 + (5.719 - p.y) * 1000) / 1280];
    c.multiplyScalar(.62);
    return undefined;
  });
  glass.append(prismZ(face, .013, .043));
  if (short) return;
  // Bold stone fillets cast shadows against the finer recessed mosaics.
  stone.finish(0xe5d6c0);
  const rail = (left: number, bottom: number, right: number, top: number): void => {
    stone.box([Math.min(here(left), here(right)), bottom, .043], [Math.max(here(left), here(right)), top, .054]);
  };
  rail(.105, 4.931, .12, 5.719);
  rail(.322, 4.931, .348, 5.371);
  rail(.322, 5.371, .705, 5.388);
  rail(.686, 5.388, .705, 5.719);
  rail(.12, 5.704, .686, 5.719);
  // Ten ribs run around each shell. The warm returns catch skylight.
  for (let i = 0; i < 10; i++) {
    const t = (i - 4.5) / 9;
    const z = DEPTH + .08 + t * .436;
    const rows = [[.517, 5.148], [.589, 5.174], [.637, 5.232], [.662, 5.315]] as const;
    const section = rows.map(([dx, h], j) => {
      const x0 = here(dx), a = z + t * (j - 2) * .023;
      const ring = [new Vector3(x0 - side * .013, h + .012, a - .019), new Vector3(x0 + side * .005, h - .009, a),
        new Vector3(x0 - side * .013, h + .012, a + .019)];
      return side > 0 ? ring.reverse() : ring;
    });
    shell(stone, section, false);
  }
}

export function arcade(stone: Inlay, glass: Inlay): void {
  frieze(stone, glass);
  for (const i of [-1.5, -.5, .5, 1.5]) for (const side of [-1, 1]) bracket(stone, glass, i * BAY, side);
}
