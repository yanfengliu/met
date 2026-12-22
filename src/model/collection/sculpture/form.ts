/** Detailed sculpture in the American Wing and Gallery 153. Worker-safe. The two
 * resolutions come from the same poses. Only their sampling density and the finest
 * marks change. Both have exactly the catalogue extents, with the origin under the work. */
import type { FormBuilder, FormShape } from '../../../build/forms.js';
import type { DetailForm, FormRecord } from '../../../build/types.js';
import type { Size } from '../types.js';
import { eleusis } from './eleusis.js';
import { eleusisTile } from './eleusis-texture.js';
import { goddess } from './goddess.js';
import { milmore } from './milmore.js';
import { boundsOf, shadeSurface } from './occlusion.js';
import type { Built } from './out.js';
import { clamp } from './vec.js';

export const SCULPTURE = 'sculpture';

interface Carving {
  readonly build: (near: boolean) => Built;
  /** Limit and switch distance of this work. The layer budgets the declared upper bound. */
  readonly triangles: number;
  readonly reach: number;
}

export const CARVINGS: Readonly<Record<number, Carving>> = Object.freeze({
  10909: { build: milmore, triangles: 148_000, reach: 3.5 },
  248268: { build: goddess, triangles: 65_000, reach: 2.1 },
  248899: { build: eleusis, triangles: 106_000, reach: 3.25 },
});

/** The worker drops the placement scale and works directly in metres. */
export function carvingDetail(id: number, { w, h, d }: Size): DetailForm | undefined {
  const entry = CARVINGS[id];
  return entry && { record: { kind: SCULPTURE, id, w, h, d }, triangles: entry.triangles, reach: entry.reach };
}

function numberOf(record: FormRecord, name: string): number {
  const value = record[name];
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) throw new Error(`Invalid sculpture ${name}`);
  return value;
}

/** Stretch the complete carving, including the negative spaces, and apply the inverse
 * transpose to normals. The distant form's remaining scale comes from its instance. */
function fit(built: Built, dimensions: readonly number[]): void {
  const { position, normal } = built.mesh, { min, max } = boundsOf(position);
  const scale = max.map((v, k) => (dimensions[k] ?? 1) / (v - (min[k] ?? 0)));
  const centre = min.map((v, k) => k === 1 ? v : .5 * (v + (max[k] ?? 0)));
  for (let i = 0; i < position.length; i += 3) {
    let length = 0;
    for (let k = 0; k < 3; k++) {
      const u = scale[k] ?? 1;
      position[i + k] = ((position[i + k] ?? 0) - (centre[k] ?? 0)) * u;
      const n = (normal[i + k] ?? 0) / u;
      length += n * n;
      normal[i + k] = n;
    }
    length = Math.sqrt(length);
    for (let k = 0; k < 3; k++) normal[i + k] = (normal[i + k] ?? 0) / length;
  }
}

export function carving(record: FormRecord, near: boolean): FormShape {
  const id = numberOf(record, 'id');
  const entry = CARVINGS[id];
  if (!entry || record.kind !== SCULPTURE) throw new Error(`Unknown sculpture ${String(id)}`);
  const size = ['w', 'h', 'd'].map(k => numberOf(record, k));
  const built = entry.build(near);
  fit(built, size);
  shadeSurface(built, near);
  if (!near) fit(built, [1, 1, 1]);
  const { position, normal, index } = built.mesh;
  const colour = Uint8Array.from(built.colour, x => Math.round(255 * Math.sqrt(clamp(x, 0, 1))));
  const finish = Uint8Array.from(built.finish, x => Math.round(255 * clamp(x, 0, 1)));
  const shape = { position, normal, colour, finish, index: position.length / 3 <= 65535 ? Uint16Array.from(index) : index };
  if (near && id === 248899) {
    const size = 672;
    return { ...shape, relief: { width: size * 2 + 1, height: size * 3 + 1, rgba: eleusisTile(size) } };
  }
  return shape;
}

export const sculptureForm: FormBuilder = record => carving(record, true);
