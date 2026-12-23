/**
 * Furniture among the gallery records classified as generic blocks. The catalogue gives dimensions and an object name, so use a shared silhouette
 * per form, in the same unit box as collection/kinds.ts, front toward +Z. The profiles and joinery are estimates. Representative Met records are
 * the armchair in 218 (42743), sofa in 527 (205522), card table in 718 (1427) and chest of drawers in 729 (2004).
 */
import { Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import type { PlaceholderEntry } from '../collection/types.js';
import { lathe, MeshBuilder } from '../lib/index.js';

/** Horizontal sections of a closed piece, from the feet up. The last coordinate lets the back of a chair slope away from the seat. */
type Section = readonly [height: number, halfWidth: number, halfDepth: number, offsetZ?: number];

function shaped(b: MeshBuilder, x: number, z: number, ...sections: Section[]): void {
  const rings = sections.map(([y, w, d, shift = 0]) => [
    new Vector3(x - w, y, z + shift + d),
    new Vector3(x + w, y, z + shift + d),
    new Vector3(x + w, y, z + shift - d),
    new Vector3(x - w, y, z + shift - d),
  ]);
  b.grid(rings, { flat: true, wrapU: true });
  b.polygon([...(rings[0] ?? [])].reverse());
  b.polygon(rings.at(-1) ?? []);
}

const sides = [-1, 1] as const;

/** Four legs with tapered shanks, a neck above each foot and a square head below the apron. */
function legs(b: MeshBuilder, height: number, width: number, depth: number): void {
  for (const sx of sides) {
    for (const sz of sides) {
      shaped(b, sx * 0.4, sz * 0.4,
        [0, width * 0.74, depth * 0.74],
        [height * 0.12, width * 0.5, depth * 0.5],
        [height * 0.78, width, depth],
        [height, width, depth]);
    }
  }
}

function chair(arms: boolean): BufferGeometry {
  const b = new MeshBuilder();
  legs(b, 0.39, 0.05, 0.05);
  shaped(b, 0, 0, [0.39, 0.46, 0.46], [0.44, 0.5, 0.5], [0.47, 0.5, 0.5], [0.49, 0.47, 0.47]);
  for (const side of sides) {
    shaped(b, 0.4 * side, -0.4, [0.49, 0.046, 0.044], [0.94, 0.04, 0.04, -0.05]);
    if (arms) {
      shaped(b, 0.4 * side, 0.32, [0.49, 0.031, 0.04], [0.655, 0.045, 0.047]);
      shaped(b, 0.4 * side, 0.025, [0.655, 0.05, 0.42], [0.69, 0.067, 0.44], [0.7, 0.054, 0.42]);
    }
  }
  // An open back with a waisted splat between the seat and the crest rail.
  shaped(b, 0, -0.4, [0.49, 0.155, 0.03], [0.62, 0.08, 0.03], [0.82, 0.165, 0.03, -0.03], [0.94, 0.12, 0.03, -0.05]);
  shaped(b, 0, -0.45, [0.94, 0.45, 0.05], [0.98, 0.48, 0.05], [1, 0.45, 0.04]);
  return b.build();
}

function sofa(): BufferGeometry {
  const b = new MeshBuilder();
  legs(b, 0.22, 0.024, 0.059);
  shaped(b, 0, 0, [0.22, 0.46, 0.46], [0.28, 0.485, 0.48], [0.36, 0.485, 0.48]);
  shaped(b, 0, -0.37, [0.36, 0.45, 0.11], [0.88, 0.45, 0.1, -0.03], [1, 0.39, 0.065, -0.055]);
  for (const side of sides) {
    // Two cushions separated by a seam, with a rolled arm on each side.
    shaped(b, 0.197 * side, 0.12, [0.36, 0.19, 0.37], [0.44, 0.194, 0.38], [0.48, 0.18, 0.36]);
    shaped(b, 0.445 * side, 0.07, [0.36, 0.044, 0.365], [0.6, 0.044, 0.365], [0.67, 0.055, 0.395], [0.72, 0.035, 0.365]);
  }
  return b.build();
}

function table(bench: boolean): BufferGeometry {
  const b = new MeshBuilder();
  const top = bench ? 0.85 : 0.93;
  legs(b, top, bench ? 0.03 : 0.04, 0.05);
  // Recessed apron under a projecting top with a bevel on its underside.
  b.box([-0.42, top - 0.115, -0.42], [0.42, top, 0.42]);
  shaped(b, 0, 0, [top, 0.47, 0.47], [top + 0.03, 0.5, 0.5], [1, 0.5, 0.5]);
  if (bench) {
    for (const side of sides) b.box([side * 0.4 - 0.015, 0.235, -0.4], [side * 0.4 + 0.015, 0.325, 0.4]);
    b.box([-0.385, 0.24, -0.032], [0.385, 0.32, 0.032]);
  }
  return b.build();
}

function roundTable(): BufferGeometry {
  return lathe({ closed: false, points: [
    [0, 0], [0.285, 0], [0.285, 0.048], [0.16, 0.1], [0.07, 0.18], [0.05, 0.24], [0.09, 0.38], [0.05, 0.52],
    [0.046, 0.76], [0.125, 0.9], [0.45, 0.93], [0.5, 0.96], [0.5, 1], [0, 1],
  ] }, { segments: 16 });
}

function casework(drawers: boolean): BufferGeometry {
  const b = new MeshBuilder();
  legs(b, 0.12, 0.04, 0.065);
  shaped(b, 0, 0, [0.12, 0.47, 0.47], [0.15, 0.49, 0.49], [0.18, 0.455, 0.455], [0.93, 0.455, 0.455], [0.97, 0.5, 0.5], [1, 0.5, 0.5]);
  if (drawers) {
    for (const y of [0.32, 0.555, 0.79]) {
      b.box([-0.42, y - 0.102, 0.455], [0.42, y + 0.102, 0.475]);
      for (const sx of sides) b.box([sx * 0.22 - 0.042, y - 0.016, 0.475], [sx * 0.22 + 0.042, y + 0.016, 0.5]);
    }
  } else {
    for (const sx of sides) {
      const x = sx * 0.216;
      b.box([x - 0.207, 0.21, 0.455], [x + 0.207, 0.9, 0.469]);
      b.box([x - 0.152, 0.25, 0.469], [x + 0.152, 0.86, 0.483]);
      b.box([sx * 0.035 - 0.012, 0.5, 0.469], [sx * 0.035 + 0.012, 0.575, 0.5]);
    }
  }
  return b.build();
}

const forms = {
  chair: () => chair(false),
  armchair: () => chair(true),
  sofa,
  bench: () => table(true),
  table: () => table(false),
  roundTable,
  cabinet: () => casework(false),
  drawers: () => casework(true),
};
type Form = keyof typeof forms;
const cache = new Map<Form, BufferGeometry>();

/** Match whole object names. The records include a chair's arm panel, a table clock, bed hangings, canopic chests and furniture miniatures. */
function form(entry: PlaceholderEntry): Form | undefined {
  if (entry.kind !== 'plinth' || entry.display === 'wall') return undefined;
  const name = entry.objectName.trim().toLowerCase();
  if (entry.display === 'vitrine') return /^side chair$/.test(name) ? 'chair' : undefined;
  if (/^(?:armchairs?|easy chair)$/.test(name)) return 'armchair';
  if (/^(?:(?:side |slipper |desk |rocking |revolving |corner )?chairs?|chair, reniseneb|sgabello)$/.test(name)) return 'chair';
  if (/^(?:(?:garden )?settee|couch|sofa)$/.test(name)) return 'sofa';
  if (name === 'bench') return 'bench';
  if (/^(?:[a-z -]+ )?table$/.test(name) && name !== 'altar table') return /\b(?:round|circular|tilt-top)\b/i.test(entry.title) ? 'roundTable' : 'table';
  if (/^(?:f?commode(?: à vantaux)?|(?:high )?chest of drawers)$/.test(name)) return 'drawers';
  if (/^(?:(?:\w+ )?cabinet(?: on stand)?|(?:desk and |secretary )?bookcase|armoire|wardrobe|cupboard|cassone|sideboard|(?:drop-front )?secretary(?: abattant| on stand)?)$/.test(name)) return 'cabinet';
  return undefined;
}

/** The shared furniture geometry for a floor display, or undefined to keep the catalogue's usual form and mount. */
export function furnitureOf(entry: PlaceholderEntry): BufferGeometry | undefined {
  const key = form(entry);
  if (key === undefined) return undefined;
  let geometry = cache.get(key);
  if (geometry === undefined) {
    geometry = forms[key]();
    cache.set(key, geometry);
  }
  return geometry;
}
