import { Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../../lib/builder.js';
import { fragments, HEIGHT, LEFT, TOP, WIDTH } from './fragments.js';
import type { Point } from './fragments.js';

export const NESPEKASHUTY = 548338;
let wall: BufferGeometry | undefined;

/** Each group of fragments projects 7 to 9 cm from the neutral support. */
export function limestone(): BufferGeometry {
  if (wall) return wall;
  const b = new MeshBuilder();
  const rear = -.38;
  b.box([-.5, 0, -.5], [.5, 1, rear]);
  const right = new Vector3(1, 0, 0), up = new Vector3(0, 1, 0);
  fragments.forEach((part, k) => {
    const shape: Point[] = part.map(([x, y]) => [(x + LEFT) / WIDTH - .5, 1 - (y + TOP) / HEIGHT]);
    const face = .5 - ((k * 13) % 17) * .012;
    b.planar(shape, [], new Vector3(0, 0, face), right, up);
    // The outlines run clockwise as seen from the room.
    const point = ([u, v]: Point, h: number): Vector3 => new Vector3(u, v, h);
    shape.forEach((a, i) => {
      const next = shape[(i + 1) % shape.length];
      if (next) b.polygon([point(a, rear), point(a, face), point(next, face), point(next, rear)]);
    });
  });
  wall = b.build();
  return wall;
}
