/** The Loggia's elevation is in metres, with +X right as seen from the pool,
 * Y above the court paving and Z out of the wall towards the pool. */
import { BufferAttribute, Color, MeshStandardMaterial, SRGBColorSpace, Texture, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder, type V2 } from '../lib/index.js';

export const HALF = 3.505;
export const DEPTH = -.326;
export const BAY = 2.28;
export const TAU = Math.PI * 2;

type Surface = (p: Vector3, normal: Vector3, colour: Color, vertex: number) => V2 | undefined;

/** Give ranges of vertices their colour and, for the inlays, the region of
 * the drawing to apply. Keep all solids of a finish in one cached geometry. */
export class Inlay extends MeshBuilder {
  private readonly fields: { start: number; colour: number; map?: Surface }[] = [];

  finish(colour: number, map?: Surface): void {
    this.fields.push({ start: this.vertexCount, colour, ...map && { map } });
  }

  coloured(): BufferGeometry {
    const g = this.build();
    const pos = g.getAttribute('position');
    const normal = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    const rgb = new Float32Array(3 * pos.count);
    const p = new Vector3(), n = new Vector3(), c = new Color();
    for (const [i, f] of this.fields.entries()) {
      const end = this.fields[i + 1]?.start ?? pos.count;
      const base = new Color(f.colour);
      for (let j = f.start; j < end; j++) {
        c.copy(base);
        const coord = f.map?.(p.fromBufferAttribute(pos, j), n.fromBufferAttribute(normal, j), c, j - f.start);
        uv.setXY(j, coord?.[0] ?? .995, coord?.[1] ?? .995);
        c.toArray(rgb, 3 * j);
      }
    }
    return g.setAttribute('color', new BufferAttribute(rgb, 3));
  }
}

/** A faceted or polished surface closed over its two convex ends. */
export function shell(b: Inlay, rows: Vector3[][], flat = true): void {
  b.grid(rows, { wrapU: true, flat, flattest: true });
  b.polygon((rows[0] ?? []).slice().reverse());
  b.polygon(rows.at(-1) ?? []);
}

/** From front centre round to the right. The two outer shafts and capitals
 * terminate on the reveal, so they have a flat chord at the wall. */
export function angle(x: number, r: number, i: number, n: number): number {
  if (Math.abs(x) < 3) return (i + .5) * TAU / n;
  const d = Math.asin((HALF - Math.abs(x)) / r);
  return (x > 0 ? Math.PI : 0) - d + i * (Math.PI + d * 2) / (n - 1);
}

export function turned(b: Inlay, x: number, n: number, points: readonly V2[], flat = true): void {
  shell(b, points.map(([r, y]) => Array.from({ length: n }, (_, i) => {
    const a = angle(x, r, i, n);
    return new Vector3(x + r * Math.sin(a), y, DEPTH + r * Math.cos(a));
  })), flat);
}

/** The viewer can start rasterising the glass before the architecture is
 * built. Compiling a material directly still gets the same drawing, once.
 * Building and checking the architecture alone needs no DOM. */
export function enamel(name: string, draw: (c: CanvasRenderingContext2D) => void, width: number, height: number, light = 0) {
  const map = new Texture();
  map.flipY = false;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const texture = (): Texture => {
    if (map.version !== 0) return map;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const c = canvas.getContext('2d');
    if (!c) throw new Error('Cannot draw the Tiffany glass.');
    draw(c);
    map.image = canvas;
    map.needsUpdate = true;
    return map;
  };
  const material = (): MeshStandardMaterial => {
    const m = new MeshStandardMaterial({
      name, vertexColors: true, roughness: light ? .36 : .307, metalness: light ? 0 : .084, map,
      color: light ? 0x99928d : 0xffffff,
      ...(light && { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: light }),
    });
    m.onBeforeCompile = texture;
    return m;
  };
  return { material, texture };
}

/** Repeatable colour and contour variation within one drawing. */
export function sequence(seed: number): () => number {
  let value = seed;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
