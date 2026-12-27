/** The two case objects with modelled outlines in gallery 302. The painted atlas draws the carving (painted/carved.ts).
 * Unit boxes follow the catalogue axes. The profiles and the depth of the small silver mount are estimates. */
import type { BufferGeometry } from 'three';

import { lazy, plate } from '../hunt/hall-build.js';
import { MeshBuilder, type V2 } from '../lib/builder.js';

const oval = (x: number, y: number, a: number, b: number, n: number): V2[] =>
  Array.from({ length: n }, (_, i) => [x + a * Math.cos(2 * Math.PI * i / n), y + b * Math.sin(2 * Math.PI * i / n)]);

const intaglio = lazy(() => {
  const b = new MeshBuilder();
  plate(b, oval(0, 0.405, 0.5, 0.405, 24), [], -0.5, 0.5);
  plate(b, oval(0, 0.86, 0.14, 0.14, 16), [oval(0, 0.86, 0.084, 0.074, 16)], -0.16, 0.16);
  return b.build();
});

const basket = lazy(() => {
  const b = new MeshBuilder();
  plate(b, [[-0.32, 0], [0.32, 0], [0.32, 0.07], [0.47, 0.83], [0.47, 0.92], [-0.47, 0.92], [-0.47, 0.83], [-0.32, 0.07]], [], -0.44, 0.44);
  b.box([-0.5, 0.92, -0.5], [0.5, 1, 0.5]);
  b.box([-0.34, 0.02, -0.46], [0.34, 0.075, 0.46]);
  for (const s of [-1, 1]) plate(b, oval(s * 0.27, 0.72, 0.16, 0.18, 14), [], 0.425, 0.495);
  return b.build();
});

export const cryptCase = (id: number): BufferGeometry | undefined => id === 456100 ? basket() : id === 464456 ? intaglio() : undefined;
