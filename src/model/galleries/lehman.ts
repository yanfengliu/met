/**
 * The Robert Lehman Wing's works among the galleries' records (950 to 963), placed by hand. The generated placements (placements.ts) know neither the
 * wing's 45° walls nor its frames, cases and court, so placed.ts takes these in their stead. Pictures hang where ../roche-south/lehman-hang.ts says,
 * in frames the rooms build; small works stand in the cases of ../roche-south/lehman-cases.ts; chests, the table and the credenza stand under them.
 * Every work is in the gallery its record names; its place in that gallery is a choice.
 */
import { Color } from 'three';
import type { BufferGeometry, Material } from 'three';

import type { InstanceColour } from '../../build/types.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { inCase, type CaseName } from '../roche-south/lehman-cases.js';
import { FOUNTAIN_AT, FOUNTAIN_BASE_Y, COURT_PAVING_Y, FIGURES_AT } from '../roche-south/lehman-court-plan.js';
import { fitOut } from '../roche-south/lehman-finish.js';
import { HUNG, hungAt, RING_CHESTS, WALLS } from '../roche-south/lehman-hang.js';
import { ROOM_FLOOR_Y } from '../roche-south/lehman-room-plan.js';
import type { GalleryPlacement, GalleryView } from './display.js';
import {
  chestForm, cistern, coveredGoblet, credenzaForm, dishForm, flask, fountainForm, goblet, horn, italianFrame, leafFrame, mirror, seatedForm, tableForm, tabernacleForm, tapestryForm, toneForm,
} from './lehman-forms.js';

export const inLehman = (gallery: string | undefined): boolean => /^9(?:5\d|6[0-3])$/.test(gallery ?? '');

const RING_FLOOR = MAIN_FLOOR_Y + 0.012;

/** A work with its back to a wall, `at` right of the wall's middle and `deep` from back to front. */
function against(id: number, wall: string, at: number, deep: number, floor: number): GalleryPlacement {
  const run = WALLS.get(wall);
  if (!run) throw new Error(`lehman.ts: no wall ${wall}`);
  const [x, z] = run.plan(run.length / 2 + at, 0.03 + deep / 2);
  return { id, x, z, floor, facing: run.facing };
}

/** What stands in the cases: which case, how far right of its middle, on which row. */
const CASED: readonly (readonly [number, CaseName, number, 'base' | 'shelf' | 'block'])[] = [
  // Maiolica: the large dishes below, the small ones and the pots on the shelf.
  [459245, 'maiolicaNorth', -0.98, 'base'], [460192, 'maiolicaNorth', 0, 'base'], [460164, 'maiolicaNorth', 0.98, 'base'],
  [459198, 'maiolicaNorth', -0.98, 'shelf'], [460129, 'maiolicaNorth', 0, 'shelf'], [460253, 'maiolicaNorth', 0.98, 'shelf'],
  [460221, 'maiolicaEast', -0.62, 'base'], [460172, 'maiolicaEast', 0.62, 'base'],
  [459197, 'maiolicaEast', 0, 'base'], [460204, 'maiolicaEast', -0.5, 'shelf'], [460189, 'maiolicaEast', 0.5, 'shelf'],
  [460158, 'maiolicaWest', -0.48, 'base'], [459244, 'maiolicaWest', 0.48, 'base'],
  [460195, 'maiolicaWest', -0.48, 'shelf'], [461567, 'maiolicaWest', 0.48, 'shelf'],
  [459248, 'cup', 0, 'block'], [459249, 'altar', 0, 'block'], [460232, 'cistern', 0, 'block'],
  // Glass.
  [460745, 'glassLeft', -0.45, 'base'], [460733, 'glassLeft', 0.4, 'base'], [459200, 'glassLeft', -0.45, 'shelf'], [461341, 'glassLeft', 0.42, 'shelf'],
  [460739, 'glassRight', -0.42, 'base'], [460746, 'glassRight', 0.45, 'base'], [460738, 'glassRight', -0.42, 'shelf'], [459199, 'glassRight', 0.45, 'shelf'],
];

export const LEHMAN_PLACEMENTS: readonly GalleryPlacement[] = [
  ...HUNG.filter((h) => h.by !== 'collection').map((h) => hungAt(h.id)),
  ...CASED.map(([id, name, u, row]) => ({ id, ...inCase(name, u, row) })),
  against(460494, 'ring/southwest', RING_CHESTS.southwest, 0.597, RING_FLOOR),
  against(461131, 'link/south-slant', 0, 0.584, RING_FLOOR),
  against(461546, 'ring/northwest', RING_CHESTS.northwest, 0.58, RING_FLOOR),
  against(460495, 'link/north-slant', 0, 0.61, RING_FLOOR),
  against(460499, 'ring/northwest', RING_CHESTS.southwest, 1.156, RING_FLOOR),
  against(208158, '954/ring', 0, 0.832, ROOM_FLOOR_Y),
  { id: 198997, x: FOUNTAIN_AT[0], z: FOUNTAIN_AT[1], floor: FOUNTAIN_BASE_Y, facing: 0 },
  ...FIGURES_AT.map(([id, x, z, facing]) => ({ id, x, z, floor: COURT_PAVING_Y, facing })),
];

/**
 * Records of the wing that are not shown: four frames that hold pictures shown here (461351 round 459092, 460701 round 459100, 461358 round 459108, 461066
 * round 459158, by their sizes); the rooms build those pictures' frames.
 */
export const LEHMAN_LEFT: readonly number[] = [461351, 460701, 461358, 461066];

const eye = (wall: string, at: number, out: number, floor: number): readonly [number, number, number] => {
  const run = WALLS.get(wall);
  if (!run) throw new Error(`lehman.ts: no wall ${wall}`);
  const [x, z] = run.plan(run.length / 2 + at, out);
  return [x, floor + 1.6, z];
};
/** A view of a work from straight in front of its wall, `out` metres off. */
function view(number: string, title: string, id: number, wall: string, at: number, out: number, floor: number, target: number): GalleryView {
  const run = WALLS.get(wall);
  if (!run) throw new Error(`lehman.ts: no wall ${wall}`);
  const [x, z] = run.plan(run.length / 2 + at, 0.1);
  return { number, title, id, eye: eye(wall, at, out, floor), target: [x, MAIN_FLOOR_Y + target, z] };
}
export const LEHMAN_VIEWS: readonly GalleryView[] = [
  view('950', 'Maiolica', 460192, '950/outer', 0, 2.3, ROOM_FLOOR_Y, 1.23),
  view('951', 'Decorative Objects', 459248, '951/north', 0, 2.1, ROOM_FLOOR_Y, 1.42),
  view('954', 'European Glass', 437242, '954/outer', 0, 2.9, ROOM_FLOOR_Y, 1.6),
  view('955', 'Robert Lehman Collection Gallery for Special Exhibitions ', 482598, '955/outer', 0, 4.4, ROOM_FLOOR_Y, 1.7),
  view('959', 'Fifteenth-Century Central and Northern Italian Paintings/Flemish Tapestries', 459205, '959/outer', 0, 4.4, ROOM_FLOOR_Y, 1.8),
  view('961', 'Nineteenth- and Twentieth-Century European Paintings', 459112, 'ring/southwest', 4.8 - (WALLS.get('ring/southwest')?.length ?? 0) / 2, 3, RING_FLOOR, 1.64),
  view('962', 'Nineteenth- and Twentieth-Century European Paintings', 459094, 'ring/northwest', 6.9 - (WALLS.get('ring/northwest')?.length ?? 0) / 2, 2.6, RING_FLOOR, 1.64),
  { number: '963', title: 'The Face of Life: Modern Portraits at The Met', id: 198997, eye: [5.4, COURT_PAVING_Y + 1.6, FOUNTAIN_AT[1]], target: [FOUNTAIN_AT[0], FOUNTAIN_BASE_Y + 0.8, FOUNTAIN_AT[1]] },
];

/** How a record of the wing is shown where the galleries' own forms do not serve. */
export interface Shown {
  readonly entry: PlaceholderEntry;
  readonly form?: BufferGeometry;
  /** A finish that needs no colour from the record. */
  readonly finish?: Material;
  readonly tint?: InstanceColour;
  /** The work alone: its frame, case or stand is part of the room. */
  readonly bare: boolean;
}

/** Where the form goes: on the floor or in a case, on a wall, or on the galleries' pedestal. */
type Way = 'floor' | 'wall' | 'plinth';
interface Own {
  readonly way: Way;
  readonly form?: () => BufferGeometry;
  /** Width and depth where the record gives a long piece's length as its depth, or an estimate for its depth. */
  readonly plan?: readonly [w: number, d: number];
  /** Keeps the galleries' own finish. */
  readonly plain?: boolean;
  /** Colours the form, or picks its pattern (../roche-south/lehman-painted.ts). */
  readonly tint?: InstanceColour;
}

/** White: clear glass, a dish of glass among the painted ones. */
const CLEAR: InstanceColour = [1, 1, 1];
const SILVER_GILT: InstanceColour = [1, 0.62, 0.2];
/** A dish's pattern follows from its record's colour. */
const fromRecord = (hex: string): InstanceColour => {
  const c = new Color(hex);
  return [0.3 + 0.6 * c.r, 0.3 + 0.6 * c.g, 0.3 + 0.6 * c.b];
};

const OWN = new Map<number, Own>([
  ...[459245, 460192, 460164, 460221, 460172, 460158, 459244, 460204, 459198, 460253, 460189, 460195].map((id): [number, Own] => [id, { way: 'floor', form: dishForm }]),
  ...[460745, 460746].map((id): [number, Own] => [id, { way: 'floor', form: dishForm, tint: CLEAR }]),
  ...[459197, 460129, 461567].map((id): [number, Own] => [id, { way: 'floor', plain: true }]),
  [459248, { way: 'floor', form: coveredGoblet, tint: SILVER_GILT }],
  [459249, { way: 'floor', form: tabernacleForm }],
  [460232, { way: 'floor', form: cistern }],
  [459200, { way: 'floor', form: goblet }],
  [459199, { way: 'floor', form: goblet }],
  [460733, { way: 'floor', form: coveredGoblet, tint: CLEAR }],
  [461341, { way: 'floor', form: coveredGoblet, tint: CLEAR }],
  [460738, { way: 'floor', form: flask }],
  [460739, { way: 'floor', form: horn, plan: [0.248, 0.1] }],
  [461607, { way: 'wall', form: mirror, plan: [0.545, 0.07] }],
  [208158, { way: 'floor', form: credenzaForm }],
  [460494, { way: 'floor', form: chestForm, plan: [1.8, 0.597] }],
  [461131, { way: 'floor', form: chestForm, plan: [1.8, 0.584] }],
  [461546, { way: 'floor', form: chestForm, plan: [1.761, 0.58] }],
  [460495, { way: 'floor', form: chestForm, plan: [1.7, 0.61] }],
  [460499, { way: 'floor', form: tableForm, plan: [1.841, 1.156] }],
  [459204, { way: 'wall', form: tabernacleForm, plan: [0.37, 0.07] }],
  [461313, { way: 'wall', form: italianFrame, plan: [0.77, 0.08] }],
  [459252, { way: 'wall', form: italianFrame, plan: [0.723, 0.08] }],
  [460904, { way: 'wall', form: italianFrame, plan: [0.72, 0.08] }],
  [461695, { way: 'wall', form: leafFrame, plan: [1.342, 0.1] }],
  // The tint tells the finish which scene to weave.
  [459205, { way: 'wall', form: tapestryForm, plan: [3.5, 0.03], tint: CLEAR }],
  [459227, { way: 'wall', form: tapestryForm, plan: [3.429, 0.03], tint: [0.7, 0.7, 0.7] }],
  // These pictures have no image in the records: the rooms frame them, and their canvases show what their titles say, broadly. First Marquet's harbour and
  // Signac's beach, Marquet's sergeant and Van Dongen's Maria, then Balthus's four: a mantel, a mountain, and two empty rooms.
  [459158, { way: 'wall', form: toneForm, plan: [0.8, 0.05], tint: [1, 1, 1] }],
  [459118, { way: 'wall', form: toneForm, plan: [0.8, 0.05], tint: [1, 1, 0.2] }],
  [459159, { way: 'wall', form: toneForm, plan: [0.711, 0.05], tint: [1, 0.2, 1] }],
  [461689, { way: 'wall', form: toneForm, plan: [0.543, 0.05], tint: [1, 0.2, 0.2] }],
  [459182, { way: 'wall', form: toneForm, plan: [1.638, 0.05], tint: [0.6, 0.6, 0.6] }],
  [482598, { way: 'wall', form: toneForm, plan: [3.658, 0.05], tint: [0.6, 0.9, 0.6] }],
  [489977, { way: 'wall', form: toneForm, plan: [1.295, 0.05], tint: [0.6, 0.3, 0.6] }],
  [484717, { way: 'wall', form: toneForm, plan: [0.813, 0.05], tint: [0.6, 0.3, 0.3] }],
  [198997, { way: 'floor', form: fountainForm }],
  [830453, { way: 'plinth', form: seatedForm }],
  [830456, { way: 'plinth', form: seatedForm }],
]);
/** Canvases whose frames the rooms build, and two woven hangings that have none. */
const CANVASES = new Set(HUNG.filter((h) => h.by === 'gallery' && !OWN.has(h.id)).map((h) => h.id));

export function lehmanShown(entry: PlaceholderEntry): Shown | undefined {
  if (!inLehman(entry.gallery)) return undefined;
  if (CANVASES.has(entry.id)) return { entry: { ...entry, kind: 'frame', display: 'wall', size: { ...entry.size, d: Math.min(entry.size.d, 0.05) } }, bare: true };
  const own = OWN.get(entry.id);
  if (own) {
    const tint = own.tint ?? (own.form === dishForm ? fromRecord(entry.colour) : undefined);
    const size = own.plan ? { h: entry.size.h, w: own.plan[0], d: own.plan[1] } : own.form === dishForm ? { ...entry.size, d: 0.14 * entry.size.w } : entry.size;
    return {
      entry: { ...entry, kind: own.way === 'wall' ? 'slab' : entry.kind, display: own.way, size },
      ...(own.form ? { form: own.form() } : {}),
      ...(own.plain ? {} : { finish: fitOut }),
      ...(tint ? { tint } : {}),
      bare: own.way !== 'plinth',
    };
  }
  return undefined;
}
