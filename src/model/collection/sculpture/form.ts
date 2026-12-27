/** Detailed sculpture in the American Wing, Gallery 153, the Roman court and the Great Hall. Worker-safe. The two
 * resolutions come from the same poses. Only their sampling density and the finest
 * marks change. Both have exactly the installed extents, with the origin under the work. */
import type { FormBuilder, FormShape } from '../../../build/forms.js';
import type { DetailForm, FormRecord } from '../../../build/types.js';
import { GALLERY_BUSTS } from '../../core/gallery-busts.js';
import { KING_FIGURE } from '../../hunt/hall-king.js';
import { galleryWorks } from '../../galleries/forms/hook.js';
import type { Size } from '../types.js';
import { bacchante } from './bacchante.js';
import { amazon } from './amazon.js';
import { aphrodite } from './aphrodite.js';
import { barnard } from './barnard.js';
import { diadoumenos } from './diadoumenos.js';
import { diana } from './diana.js';
import { diskos } from './diskos.js';
import { duck } from './duck.js';
import { duckMount } from './duck-mount.js';
import { drapedWoman } from './draped-woman.js';
import { eirene } from './eirene.js';
import { eleusis } from './eleusis.js';
import { eleusisTile } from './eleusis-texture.js';
import { frog } from './frog.js';
import { goddess } from './goddess.js';
import { hiawatha } from './hiawatha.js';
import { installedSize, onDrum } from './installation.js';
import type { Sculpture } from './installation.js';
import { melvin } from './melvin.js';
import { milmore } from './milmore.js';
import { nydia } from './nydia.js';
import { boundsOf, shadeSurface } from './occlusion.js';
import type { Built } from './out.js';
import { ruth } from './ruth.js';
import { limitsOf, thinned } from './thin.js';
import { torso } from './torso.js';
import { warrior } from './warrior.js';
import { ROMAN_CARVINGS } from '../roman/index.js';
import { clamp } from './vec.js';

export const SCULPTURE = 'sculpture';

interface Carving {
  readonly build: (near: boolean) => Built;
  /** Limit and switch distance of this work. The layer budgets the declared upper bound. */
  readonly triangles: number;
  readonly reach: number;
}

export const CARVINGS: Readonly<Record<number, Carving>> = Object.freeze({
  10105: { build: barnard, triangles: 205_000, reach: 4.65 },
  12004: { build: hiawatha, triangles: 170_000, reach: 3.8 },
  11477: { build: duck, triangles: 153_000, reach: 3.2 },
  11476: { build: bacchante, triangles: 171_000, reach: 4.25 },
  12547: { build: frog, triangles: 97_000, reach: 3.2 },
  11952: { build: ruth, triangles: 187_000, reach: 3.75 },
  10912: { build: melvin, triangles: 228_000, reach: 4.42 },
  10909: { build: milmore, triangles: 203_000, reach: 4.45 },
  11998: { build: diana, triangles: 171_000, reach: 5.15 },
  11951: { build: nydia, triangles: 202_000, reach: 3.85 },
  856959: { build: aphrodite, triangles: 211_000, reach: 5.25 },
  247004: { build: drapedWoman, triangles: 224_000, reach: 3.95 },
  250556: { build: torso, triangles: 120_000, reach: 2.7 },
  247173: { build: eirene, triangles: 198_000, reach: 4 },
  251838: { build: diadoumenos, triangles: 195_000, reach: 3.8 },
  251929: { build: warrior, triangles: 194_000, reach: 4 },
  253373: { build: amazon, triangles: 226_000, reach: 4.1 },
  247967: { build: diskos, triangles: 66_000, reach: 2.15 },
  248268: { build: goddess, triangles: 65_000, reach: 2.1 },
  248899: { build: eleusis, triangles: 106_000, reach: 3.25 },
  ...ROMAN_CARVINGS,
});

/** Carvings that stand for no catalogued object: the two busts before Tiepolo's Triumph and the seated king of the Great Hall. */
export const UNLISTED = [...GALLERY_BUSTS, KING_FIGURE] as const;
const OTHERS: Readonly<Record<number, Carving>> = Object.fromEntries(UNLISTED.map(({ id, triangles, reach, build }) => [id, { build, triangles, reach }]));
const carvingOf = (id: number): Carving | undefined => CARVINGS[id] ?? OTHERS[id];

/** The worker drops the placement scale and works directly in metres. */
export function carvingDetail(id: number, { w, h, d }: Size): DetailForm | undefined {
  const entry = carvingOf(id);
  return entry && { record: { kind: SCULPTURE, id, w, h, d }, triangles: entry.triangles, reach: entry.reach };
}

function numberOf(record: FormRecord, name: string): number {
  const value = record[name];
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) throw new Error(`Invalid sculpture ${name}`);
  return value;
}

/** Stretch the complete carving, including the negative spaces, and apply the inverse
 * transpose to normals. The distant form's remaining scale comes from its instance. */
function fit(built: Sculpture, dimensions: readonly number[]): void {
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
    // Across JS engines the residual of two cancelling terms on an axial
    // face can differ by a few quadrillionths, e.g. in the foundry stamp.
    for (let k = 0; k < 3; k++) {
      const value = (normal[i + k] ?? 0) / length;
      normal[i + k] = Math.abs(value) < 1e-12 ? 0 : value;
    }
  }
}

export function carving(record: FormRecord, near: boolean): FormShape {
  const id = numberOf(record, 'id');
  const entry = carvingOf(id);
  if (!entry || record.kind !== SCULPTURE) throw new Error(`Unknown sculpture ${String(id)}`);
  const size = { w: numberOf(record, 'w'), h: numberOf(record, 'h'), d: numberOf(record, 'd') };
  const dimensions = installedSize(id, size);
  let built: Sculpture = entry.build(near);
  if (id === 11477) {
    fit(built, [size.w, size.h, size.d]);
    built = onDrum(built, duckMount(near));
  }
  fit(built, [dimensions.w, dimensions.h, dimensions.d]);
  shadeSurface(built, near);
  if (!near) {
    built = thinned(built, limitsOf(id, entry.reach), id);
    fit(built, [1, 1, 1]);
  }
  const { position, normal, index } = built.mesh;
  // Fill the upload buffers in place. TypedArray.from with a mapper
  // materialises an intermediate list of up to 350,000 numbers per carving.
  const colour = new Uint8Array(built.colour.length), finish = new Uint8Array(built.finish.length);
  for (let i = 0; i < colour.length; i++) colour[i] = Math.round(255 * Math.sqrt(clamp(built.colour[i] ?? 0, 0, 1)));
  for (let i = 0; i < finish.length; i++) finish[i] = Math.round(255 * clamp(built.finish[i] ?? 0, 0, 1));
  const shape = { position, normal, colour, finish, index: position.length / 3 <= 65535 ? Uint16Array.from(index) : index };
  if (near && id === 248899) {
    const size = 672;
    return { ...shape, relief: { width: size * 2 + 1, height: size * 3 + 1, rgba: eleusisTile(size) } };
  }
  return shape;
}

/** A record with a `work` is one of the numbered galleries' works, which makers of their own build (src/model/galleries/forms/near.ts). */
export const sculptureForm: FormBuilder = record => {
  if (record['work'] === undefined) return carving(record, true);
  if (!galleryWorks.build) throw new Error('The makers of the galleries\' works are loaded in the form worker alone: import src/model/galleries/forms/near.ts.');
  return galleryWorks.build(record);
};
