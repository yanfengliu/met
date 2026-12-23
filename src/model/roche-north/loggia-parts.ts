/** The Loggia's elevation is in metres, with +X right as seen from the pool,
 * Y above the court paving and Z out of the wall towards the pool. */
import { BufferAttribute, Color, MeshStandardMaterial, SRGBColorSpace, Texture, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder, type V2 } from '../lib/index.js';
import { glassPicture } from './loggia-glass.js';
import type { Glass, Picture } from './loggia-glass.js';
import { TAU } from './loggia-pen.js';

export const HALF = 3.505;
export const DEPTH = -.326;
export const BAY = 2.28;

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

const glazed = new Map<Glass, Texture>();

/** The drawing `glass` as a texture, empty until it is drawn. */
function glassMap(glass: Glass): Texture {
  const known = glazed.get(glass);
  if (known !== undefined) return known;
  const map = new Texture();
  map.flipY = false;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  glazed.set(glass, map);
  return map;
}

/** Gives the drawing `glass` its picture, whoever drew it (src/viewer/first-model.ts). */
export function glaze(glass: Glass, { pixels, width, height }: Picture): void {
  const map = glassMap(glass);
  map.image = new ImageData(pixels, width, height);
  map.needsUpdate = true;
}

/** The materials of the glass `glass`, lit from behind by `light`. A drawing nobody has made by the time its first program is, is drawn then; building and
 * checking the architecture alone needs no DOM. */
export function enamel(name: string, glass: Glass, light = 0): MeshStandardMaterial {
  const map = glassMap(glass);
  const m = new MeshStandardMaterial({
    name, vertexColors: true, roughness: light ? .36 : .307, metalness: light ? 0 : .084, map,
    color: light ? 0x99928d : 0xffffff,
    ...(light && { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: light }),
  });
  m.onBeforeCompile = () => {
    if (map.version === 0) glaze(glass, glassPicture(glass));
  };
  return m;
}
