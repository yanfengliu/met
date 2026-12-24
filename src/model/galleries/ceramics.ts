/**
 * Vessel silhouettes for the galleries (docs/research/galleries.md, Objects and docs/research/collection.md, Forms). The Met's object name chooses
 * a shape. The profiles and handles are estimates shared by type. The record supplies the size, colour and finish, including for glass and metal.
 * The handles of neck-amphora 248292 and kylix 256167, the flaring lip of krater 247965 and the long neck of bottle 544781 illustrate the types.
 * As in collection/kinds.ts, +Z faces the visitor and the whole piece including the handles fills the unit box on Y = 0.
 */
import type { BufferGeometry } from 'three';

import { ringedDish } from '../collection/kinds.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { MeshBuilder, lathe, sweep } from '../lib/index.js';
import type { V2 } from '../lib/index.js';
import { berlinProfile, MUSICIAN } from './berlin-profile.js';
import { GEOMETRIC_KRATERS, geometricKrater } from './geometric.js';

/** A handle or spout with an oval section, swept in the plane of the silhouette and capped at both ends. */
function fitting(body: MeshBuilder, path: readonly V2[], radius: number, paired = false): void {
  const points = Array.from({ length: 6 }, (_, i): V2 => [radius * Math.cos(i * Math.PI / 3), 1.6 * radius * Math.sin(i * Math.PI / 3)]);
  for (const sign of paired ? [-1, 1] : [1]) {
    body.append(sweep({ closed: true, points }, path.map(([x, y]) => [sign * x, y, 0]), { up: [0, 0, 1], profileCreaseDeg: 110, pathCreaseDeg: 95 }));
  }
}

/** Each turned profile runs from the base centre over the rim and down into the mouth before closing on the axis. */
function vessel(profile: readonly V2[], fittings?: (body: MeshBuilder) => void): BufferGeometry {
  const body = lathe({ closed: false, points: profile }, { segments: fittings === undefined ? 16 : 12, profileCreaseDeg: 52 });
  if (fittings === undefined) return body;
  const builder = new MeshBuilder();
  builder.append(body);
  fittings(builder);
  const form = builder.build();
  // The handles extend the width only. Centre even a single-handled vessel on its footprint.
  const box = form.boundingBox;
  if (box === null) throw new Error('No bounds for a gallery vessel.');
  const width = box.max.x - box.min.x;
  return form.translate(-(box.max.x + box.min.x) / 2, 0, 0).scale(1 / width, 1, 1);
}

const shapes = {
  berlin: berlinProfile,
  geometric: geometricKrater,
  amphora: () => vessel([
    [0, 0], [0.22, 0], [0.22, 0.036], [0.15, 0.065], [0.32, 0.22], [0.45, 0.4], [0.5, 0.54], [0.48, 0.62],
    [0.4, 0.69], [0.19, 0.77], [0.18, 0.92], [0.24, 0.95], [0.24, 1], [0.17, 1], [0.145, 0.9], [0, 0.84],
  ], (b) => { fitting(b, [[0.4, 0.65], [0.53, 0.71], [0.55, 0.8], [0.51, 0.88], [0.4, 0.92], [0.27, 0.92], [0.17, 0.9]], 0.032, true); }),
  krater: () => vessel([
    [0, 0], [0.27, 0], [0.27, 0.06], [0.17, 0.1], [0.15, 0.18], [0.31, 0.26], [0.39, 0.4], [0.43, 0.73],
    [0.47, 0.92], [0.5, 0.95], [0.5, 1], [0.46, 1], [0.39, 0.73], [0.35, 0.41], [0.25, 0.29], [0, 0.26],
  ], (b) => { fitting(b, [[0.375, 0.46], [0.52, 0.53], [0.61, 0.66], [0.59, 0.73], [0.51, 0.74], [0.41, 0.67]], 0.035, true); }),
  kylix: () => vessel([
    [0, 0], [0.215, 0], [0.22, 0.055], [0.1, 0.1], [0.06, 0.17], [0.05, 0.35], [0.1, 0.44], [0.27, 0.51],
    [0.4, 0.65], [0.48, 0.84], [0.5, 1], [0.478, 1], [0.45, 0.86], [0.37, 0.68], [0.24, 0.55], [0, 0.48],
  ], (b) => { fitting(b, [[0.392, 0.67], [0.53, 0.68], [0.63, 0.8], [0.64, 0.9], [0.6, 0.95], [0.475, 0.88]], 0.024, true); }),
  lekythos: () => vessel([
    [0, 0], [0.35, 0], [0.35, 0.05], [0.28, 0.07], [0.43, 0.18], [0.5, 0.57], [0.49, 0.64], [0.4, 0.68],
    [0.12, 0.72], [0.115, 0.88], [0.21, 0.91], [0.245, 1], [0.14, 1], [0.08, 0.92], [0, 0.9],
  ], (b) => { fitting(b, [[0.38, 0.65], [0.5, 0.72], [0.52, 0.82], [0.45, 0.88], [0.32, 0.88], [0.1, 0.84]], 0.027); }),
  ewer: () => vessel([
    [0, 0], [0.31, 0], [0.32, 0.04], [0.24, 0.09], [0.42, 0.22], [0.5, 0.36], [0.47, 0.47], [0.24, 0.66],
    [0.18, 0.78], [0.2, 0.9], [0.29, 0.97], [0.29, 1], [0.24, 1], [0.15, 0.89], [0, 0.83],
  ], (b) => {
    fitting(b, [[0.4, 0.49], [0.64, 0.58], [0.76, 0.74], [0.72, 0.87], [0.59, 0.92], [0.41, 0.91], [0.16, 0.83]], 0.04);
    // The pouring spout rises opposite the loop handle.
    fitting(b, [[-0.37, 0.41], [-0.56, 0.55], [-0.66, 0.79], [-0.79, 0.9]], 0.062);
  }),
  bottle: () => vessel([
    [0, 0], [0.29, 0], [0.29, 0.04], [0.41, 0.11], [0.49, 0.22], [0.5, 0.32], [0.45, 0.42], [0.27, 0.54],
    [0.155, 0.66], [0.135, 0.92], [0.18, 0.95], [0.18, 1], [0.105, 1], [0.09, 0.91], [0, 0.88],
  ]),
  // Its foot is a ring in life. Nobody sees under it, so here it is closed flat.
  bowl: () => vessel([
    [0, 0], [0.205, 0], [0.205, 0.13], [0.33, 0.26], [0.43, 0.48], [0.49, 0.79],
    [0.5, 1], [0.47, 1], [0.45, 0.8], [0.4, 0.55], [0.31, 0.35], [0.2, 0.24], [0, 0.21],
  ]),
  // The record can give a dish's diameter as both height and width, with its thickness as depth (e.g. object 258423).
  plate: () => ringedDish().clone().rotateX(Math.PI / 2).translate(0, 0.5, -0.5),
};

type Shape = keyof typeof shapes;
const shared = new Map<Shape, BufferGeometry>();

function shapeOf({ id, kind, objectName, size }: PlaceholderEntry): Shape | undefined {
  const name = objectName.trim().toLowerCase();
  // Table ware the records' names leave among the blocks: a tall cup on its foot (188923), a baluster with a domed top (198319).
  if (kind === 'plinth') return name === 'goblet' ? 'bowl' : name === 'sugar caster' ? 'bottle' : undefined;
  if (kind !== 'vessel') return undefined;
  if (id === MUSICIAN) return 'berlin';
  if (GEOMETRIC_KRATERS.has(id)) return 'geometric';
  if (/\b(?:fragment|lid|cover|knob|bail|handle of|in the form of)\b/.test(name)) return undefined;
  if (/\b(?:dish|plate|bowl|basin)\b/.test(name) && size.d < size.w * 0.2 && Math.abs(size.h - size.w) < size.w * 0.1) return 'plate';
  if (/\bamphora\b/.test(name) || name === 'jar, two-handled') return 'amphora';
  if (/\bkrater\b/.test(name)) return 'krater';
  if (/\bkylix\b/.test(name)) return 'kylix';
  if (/\blekythos\b/.test(name)) return 'lekythos';
  if (name === 'ewer' || name === 'pitcher') return 'ewer';
  if (/\bbottle\b/.test(name) || name === 'jar, long-necked') return 'bottle';
  if (/\bbowl\b/.test(name)) return 'bowl';
  return undefined;
}

/** Return one cached mesh per named shape. The caller handles the other vessels with its usual jar or dish. */
export function ceramicOf(entry: PlaceholderEntry): BufferGeometry | undefined {
  const shape = shapeOf(entry);
  if (shape === undefined) return undefined;
  let form = shared.get(shape);
  if (form === undefined) {
    form = shapes[shape]();
    shared.set(shape, form);
  }
  return form;
}
