/**
 * A builder for small made things (cars, signals, carts, lamps): faces that carry their own colour and finish, so one material draws them all.
 * Every shape is closed and wound outward unless it says otherwise. Metres; +Y up.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { ballOf, geometryOf, indexOf } from './arrays.js';
import type { Arrays } from './arrays.js';
import type { Rgb } from './crown.js';

/** How a face takes the light (./coat-material.ts). `paint` also takes the instance's colour; `cloth` lets some of the sun through. */
export const FINISH = { matt: 0, paint: 1, glass: 2, metal: 3, glow: 4, cloth: 5 } as const;
export interface Coat {
  readonly rgb: Rgb;
  readonly finish: number;
}
export const coat = (r: number, g: number, b: number, finish: number = FINISH.matt): Coat => ({ rgb: [r, g, b], finish });

export type P3 = readonly [x: number, y: number, z: number];

export interface Mark {
  readonly role: number;
  readonly at: Matrix4;
}

export class CoatBuilder {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly coat: number[] = [];
  private readonly index: number[] = [];
  /** Every shape that follows is placed by this. */
  at = new Matrix4();
  /** Places a piece gives a name, for what is drawn there apart. */
  readonly marks: Mark[] = [];

  /** How much of the index is written so far. */
  get size(): number {
    return this.index.length;
  }

  mark(role: number): void {
    this.marks.push({ role, at: this.at.clone() });
  }

  /** A corner at (x, y, z) whose skin looks along (u, v, w). */
  private vertex(x: number, y: number, z: number, u: number, v: number, w: number, c: Coat): number {
    const e = this.at.elements;
    this.position.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    // The builder only turns and moves, so a normal turns like a point.
    this.normal.push(e[0] * u + e[4] * v + e[8] * w, e[1] * u + e[5] * v + e[9] * w, e[2] * u + e[6] * v + e[10] * w);
    // Square roots, so that dark colours keep their steps in a byte.
    const [red, green, blue] = c.rgb;
    this.coat.push(Math.round(255 * Math.sqrt(Math.min(1, red))), Math.round(255 * Math.sqrt(Math.min(1, green))), Math.round(255 * Math.sqrt(Math.min(1, blue))), c.finish);
    return this.position.length / 3 - 1;
  }

  /** A flat polygon, anticlockwise seen from its front. */
  face(points: readonly P3[], c: Coat): void {
    const [a, b, d] = [points[0], points[1], points[points.length - 1]];
    if (a === undefined || b === undefined || d === undefined) return;
    const n = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize();
    const first = this.position.length / 3;
    for (const [x, y, z] of points) this.vertex(x, y, z, n.x, n.y, n.z, c);
    for (let k = 1; k + 1 < points.length; k += 1) this.index.push(first, first + k, first + k + 1);
  }

  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: Coat): void {
    this.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c);
    this.face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], c);
    this.face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], c);
    this.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], c);
    this.face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], c);
    this.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], c);
  }

  /** A solid turned about Y from its outline, (radius, y) from the bottom up; closed where a radius is 0 or by flat ends. `colour` may differ by side. */
  turned(outline: readonly (readonly [r: number, y: number])[], sides: number, colour: Coat | ((side: number, ring: number) => Coat)): void {
    const pick = typeof colour === 'function' ? colour : (): Coat => colour;
    const ring = Array.from({ length: sides + 1 }, (_, k) => [Math.cos((2 * Math.PI * k) / sides), Math.sin((2 * Math.PI * k) / sides)] as const);
    for (let j = 0; j + 1 < outline.length; j += 1) {
      const [r0, y0] = outline[j] ?? [0, 0];
      const [r1, y1] = outline[j + 1] ?? [0, 0];
      const l = Math.hypot(y1 - y0, r0 - r1) || 1;
      // How far the side looks out, and up.
      const [out, up] = [(y1 - y0) / l, (r0 - r1) / l];
      for (let k = 0; k < sides; k += 1) {
        const c = pick(k, j);
        const [[c0, s0], [c1, s1]] = [ring[k] ?? [1, 0], ring[k + 1] ?? [1, 0]];
        const a = this.vertex(r0 * c0, y0, -r0 * s0, out * c0, up, -out * s0, c);
        this.vertex(r0 * c1, y0, -r0 * s1, out * c1, up, -out * s1, c);
        this.vertex(r1 * c1, y1, -r1 * s1, out * c1, up, -out * s1, c);
        this.vertex(r1 * c0, y1, -r1 * s0, out * c0, up, -out * s0, c);
        if (r0 > 1e-6) this.index.push(a, a + 1, a + 2);
        if (r1 > 1e-6) this.index.push(a, a + 2, a + 3);
      }
    }
    const end = ([r, y]: readonly [number, number], way: 1 | -1): P3[] => Array.from({ length: sides }, (_, k): P3 => {
      const [cos, sin] = ring[way > 0 ? k : sides - k] ?? [1, 0];
      return [r * cos, y, -r * sin];
    });
    const [first, last] = [outline[0], outline[outline.length - 1]];
    if (first !== undefined && first[0] > 1e-6) this.face(end(first, -1), pick(0, 0));
    if (last !== undefined && last[0] > 1e-6) this.face(end(last, 1), pick(0, outline.length - 2));
  }

  /** A round bar from a to b. */
  bar(a: P3, b: P3, radius: number, sides: number, c: Coat): void {
    const keep = this.at;
    const from = new Vector3(...a);
    const way = new Vector3(...b).sub(from);
    const length = way.length();
    const y = way.normalize();
    const x = new Vector3(Math.abs(y.x) > 0.9 ? 0 : 1, 0, Math.abs(y.x) > 0.9 ? 1 : 0).cross(y).normalize();
    const z = new Vector3().crossVectors(x, y);
    this.at = keep.clone().multiply(new Matrix4().makeBasis(x, y, z).setPosition(from));
    this.turned([[radius, 0], [radius, length]], sides, c);
    this.at = keep;
  }

  /**
   * A skin over rows of points, all rows alike long: the front is where (next point − point) × (next row − row) looks. Normals are smooth, and `c` colours
   * the quad between points i, i+1 of rows j, j+1; null leaves it open.
   */
  skin(rows: readonly (readonly P3[])[], c: (i: number, j: number) => Coat | null): void {
    const m = rows.length;
    const n = rows[0]?.length ?? 0;
    const v = (j: number, i: number): Vector3 => new Vector3(...(rows[Math.min(m - 1, Math.max(0, j))]?.[Math.min(n - 1, Math.max(0, i))] ?? [0, 0, 0]));
    const normals = rows.map((_, j) => Array.from({ length: n }, (_x, i) => {
      const du = v(j, i + 1).sub(v(j, i - 1));
      const dv = v(j + 1, i).sub(v(j - 1, i));
      const out = du.cross(dv);
      return out.lengthSq() > 1e-12 ? out.normalize() : new Vector3(0, 1, 0);
    }));
    for (let j = 0; j + 1 < m; j += 1) {
      for (let i = 0; i + 1 < n; i += 1) {
        const face = c(i, j);
        if (face === null) continue;
        const id = (q: number, p: number): number => {
          const [[x, y, z], n] = [rows[q]?.[p] ?? [0, 0, 0], normals[q]?.[p]];
          return this.vertex(x, y, z, n?.x ?? 0, n?.y ?? 1, n?.z ?? 0, face);
        };
        const [a, b, d, e] = [id(j, i), id(j, i + 1), id(j + 1, i + 1), id(j + 1, i)];
        this.index.push(a, b, d, a, d, e);
      }
    }
  }

  arrays(): Arrays {
    const { position, normal, coat, index } = this;
    return {
      parts: { position: { array: new Float32Array(position), size: 3 }, normal: { array: new Float32Array(normal), size: 3 }, coat: { array: new Uint8Array(coat), size: 4 } },
      index: indexOf(index, position.length / 3),
      ball: ballOf(position),
    };
  }

  build(): BufferGeometry {
    return geometryOf(this.arrays());
  }
}
