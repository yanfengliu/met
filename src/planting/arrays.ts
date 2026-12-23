/**
 * Meshes as plain arrays. What takes long to grow is grown as these (./grow.ts), so that a worker can do it and hand the arrays over without a copy; making the
 * page's geometry round them takes no time.
 */
import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three';

export interface Part {
  readonly array: Float32Array<ArrayBuffer> | Int8Array<ArrayBuffer> | Uint8Array<ArrayBuffer>;
  /** Numbers to a vertex. */
  readonly size: number;
  /** Whether the shader reads a byte as a share of its range. */
  readonly share?: boolean;
}

/** A ball: its middle and its radius, metres. */
export type Ball = readonly [x: number, y: number, z: number, r: number];

export interface Arrays {
  /** The mesh's attributes by name. */
  readonly parts: Readonly<Record<string, Part>> & { readonly position: Part };
  readonly index: Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>;
  /** A ball round every vertex. */
  readonly ball: Ball;
}

/** The ball round the box of these points. */
export function ballOf(position: ArrayLike<number>): Ball {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < position.length; k += 1) {
    const [axis, v] = [k % 3, position[k] ?? 0];
    if (v < (low[axis] ?? 0)) low[axis] = v;
    if (v > (high[axis] ?? 0)) high[axis] = v;
  }
  const [x0 = 0, y0 = 0, z0 = 0] = low;
  const [x1 = 0, y1 = 0, z1 = 0] = high;
  return position.length === 0 ? [0, 0, 0, 0] : [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2];
}

/** An index in as few bytes as its vertices allow. */
export const indexOf = (index: ArrayLike<number>, vertices: number): Arrays['index'] => (vertices > 65535 ? new Uint32Array(index) : new Uint16Array(index));

export const sphereOf = ([x, y, z, r]: Ball): Sphere => new Sphere(new Vector3(x, y, z), r);

export function geometryOf({ parts, index, ball }: Arrays): BufferGeometry {
  const g = new BufferGeometry();
  for (const [name, { array, size, share = false }] of Object.entries(parts)) g.setAttribute(name, new BufferAttribute(array, size, share));
  g.setIndex(new BufferAttribute(index, 1));
  g.boundingSphere = sphereOf(ball);
  return g;
}
