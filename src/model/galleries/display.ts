/** The supports of the numbered galleries. The card keeps the record's measurements, including its estimated axes. */
import { Box3, Matrix4, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';

import type { InstanceColour } from '../../build/types.js';
import { canvas } from '../collection/kinds.js';
import { artworkPieces } from '../collection/place.js';
import type { ArtPiece, Placement } from '../collection/place.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { SHROUD } from '../egypt/shroud.js';
import { egyptianWork } from '../egypt/works.js';
import { MeshBuilder } from '../lib/builder.js';
import { medievalWork } from '../medieval/cores.js';
import { facade, PERNEB, TOMB } from './perneb.js';
import { CHAPEL, RAEMKAI } from './raemkai.js';
import { wallWork } from './wall-work.js';
import { cryptCase } from './crypt-cases.js';
import { BOLTON, boltonPanels } from './bolton.js';
import { boltonGlass, jubalGlass, miriamGlass } from './bolton-glass.js';
import { ceramicOf } from './ceramics.js';
import { furnitureOf } from './furniture.js';
import { madeOf } from './forms/made.js';
import type { Made } from './forms/made.js';
import { hung } from './hung.js';
import { lehmanShown } from './lehman.js';
import { LINTEL, lintel, lintelStone } from './lintel.js';
import { LION_CUB, lionCub } from './lion-cub.js';
import { sardis } from './sardis.js';
import { FOOT, PLATFORM, SARDIS } from './sardis-plan.js';
import { mountedShroud } from './shroud-frame.js';
import { limestone, NESPEKASHUTY } from './painted/blocks.js';

/** Appleton's organ on the Arms and Armor Court's balcony, which mmw/armor-organ.ts draws round this step's block of its body. */
export const ORGAN = 503670;
let organForm: BufferGeometry | undefined;
let boltonForm: ReturnType<typeof boltonPanels> | undefined;
const bolton = (): ReturnType<typeof boltonPanels> => boltonForm ??= boltonPanels();
const organBody = (): BufferGeometry => {
  const b = new MeshBuilder();
  b.box([-0.5, 0, -0.5], [0.5, 0.74, 0.5]);
  return b.build();
};

export interface Display {
  readonly entry: PlaceholderEntry;
  readonly form?: BufferGeometry;
  /** Where the form's pieces stand in its unit box, when it does not fill that box itself. */
  readonly parts?: readonly Matrix4[];
  /** A finish of its own, and the tint it takes there. */
  readonly finish?: Material;
  readonly tint?: InstanceColour;
  /** The work alone: its frame, case or stand is part of its room. */
  readonly bare?: boolean;
  /** Its far shape's colours and its near form, where the makers build it. */
  readonly made?: Made;
}

/** The deepest a painting hangs off its wall, metres: some records give the depth of a case, or a third number that is none (437010: 0.69 m). */
const PICTURE_DEPTH = 0.08;

/** Cloth and paper hang flat, and a carved panel stands out by its boards: the third number of their records is a guess, a case's, or a second piece's (189718: two panels in one record, 2.19 m). */
const FLAT = /tapestr|wallpaper|carpet|feather|cotton|wool|silk/i, CLOTH_DEPTH = 0.03, PANEL_THICK = 0.08;
/** The measurements in the record describe the orientation on display only with their labels. */
const TURNED: Readonly<Record<number, PlaceholderEntry['size']>> = {
  255013: { w: 0.67, h: 0.324, d: 0.12 },
  // Relief from the Tomb of Nespekashuty, as displayed. Length runs along the wall and thickness runs into the room.
  548338: { w: 3.03, h: 1.27, d: 0.1 },
  553249: { w: 0.178, h: 0.229, d: 0.022 },
};

/** How the galleries show a work: one the makers build (./forms/made.ts) at the size its near form is built at, any other in the plain way below. */
export function displayOf(entry: PlaceholderEntry): Display {
  const plain = plainDisplayOf(entry), made = madeOf(entry.id);
  if (entry.id === NESPEKASHUTY) return {
    ...plain,
    entry: { ...plain.entry, sizeFrom: { w: 'measurements', h: 'measurements', d: 'dimensions' } },
    form: limestone(),
  };
  if (entry.id === LINTEL) return { ...plain, form: lintel(), finish: lintelStone };
  if (!made) return plain;
  return { entry: { ...plain.entry, size: made.size }, form: made.form, made, ...(plain.bare ? { bare: true } : {}) };
}

/** The fallback for an unfamiliar object name in the generated data is a block. Show furniture on its feet
 * and works on paper in frames. An estimated block depth is replaced by the depth of a mounting board. */
export function plainDisplayOf(entry: PlaceholderEntry): Display {
  // Vanderlyn's panorama is 49.5 m round. Hang the museum's reduced view of it at the width the room allows, in its own proportions.
  if (entry.id === 13052 && entry.image) return { entry: { ...entry, size: { ...entry.size, h: entry.size.w * entry.image.height / entry.image.width } } };
  // The 'figures' of gallery 302 are limestone fragments of friezes and lintels. Mount their reliefs on the sides of the crypt.
  if (entry.gallery === '302' && entry.kind === 'figure' && /limestone/i.test(entry.medium)) {
    const size = entry.sizeFrom.d === 'estimate' ? { ...entry.size, d: Math.min(PANEL_THICK, entry.size.d) } : entry.size;
    return { entry: { ...entry, kind: 'slab', display: 'wall', size } };
  }
  // Keep the capital and the amulet in their cases, with the carved face on the outward side.
  if (entry.id === 456100 || entry.id === 464456) {
    const size = entry.id === 464456 && entry.sizeFrom.d === 'estimate' ? { ...entry.size, d: 0.012 } : entry.size;
    return { entry: { ...entry, kind: 'slab', size } };
  }
  // A linen tunic on a mounting board. The third dimension in the data is an estimate.
  if (entry.id === 444376) return { entry: { ...entry, kind: 'slab', display: 'wall', size: { ...entry.size, d: CLOTH_DEPTH } } };
  if (entry.id === SARDIS) {
    const size = { h: entry.size.h + FOOT, w: PLATFORM, d: PLATFORM };
    return { entry: { ...entry, size, display: 'floor' }, form: sardis() };
  }
  // In the Schastey room a side chair's first height is that of the seat. The full chairs stand on the floor (scripts/forms/things-shaped.ts).
  if (entry.id === 20498 || entry.id === 20499) return { entry: { ...entry, display: 'floor' } };
  if (entry.id === ORGAN) return { entry: { ...entry, display: 'floor' }, form: (organForm ??= organBody()) };
  // The Boltons' window keeps the recorded height and width. Estimate only the depth of the tracery and glazing.
  if (entry.id === BOLTON) {
    const size = entry.sizeFrom.d === 'estimate' ? { ...entry.size, d: .16 } : entry.size;
    return { entry: { ...entry, size }, form: bolton().whole, finish: boltonGlass };
  }
  if (entry.id === LION_CUB) return { entry, form: lionCub() };
  if (entry.id === RAEMKAI) return { entry, form: canvas(), parts: CHAPEL };
  if (entry.id === PERNEB) return { entry: { ...entry, display: 'floor', size: TOMB }, form: facade() };
  const own = egyptianWork(entry) ?? medievalWork(entry) ?? lehmanShown(entry);
  if (own) return own;
  const furniture = furnitureOf(entry);
  if (furniture) return { entry: entry.display === 'vitrine' ? entry : { ...entry, display: 'floor' }, form: furniture };
  const vessel = ceramicOf(entry);
  if (vessel) return { entry, form: vessel };
  if (wallWork(entry)) {
    const size = entry.sizeFrom.d === 'estimate' ? { ...entry.size, d: 0.025 } : entry.size;
    return { entry: { ...entry, kind: 'frame', display: 'wall', size } };
  }
  // A plaquette is a small relief, cast thin.
  if (/^plaquette$/i.test(entry.objectName)) return { entry: { ...entry, kind: 'slab', size: { ...entry.size, d: 0.02 } } };
  const turned = TURNED[entry.id];
  if (turned) return { entry: { ...entry, size: turned } };
  if (entry.kind === 'slab' && entry.display === 'wall') {
    const deep = FLAT.test(`${entry.objectName} ${entry.medium}`) ? CLOTH_DEPTH : /^panel$/i.test(entry.objectName) && /oak|wood/i.test(entry.medium) ? PANEL_THICK : Infinity;
    if (entry.size.d > deep) return { entry: { ...entry, size: { ...entry.size, d: deep } } };
  }
  if (entry.kind === 'frame' && entry.display === 'wall' && entry.size.d > PICTURE_DEPTH) return { entry: { ...entry, size: { ...entry.size, d: PICTURE_DEPTH } } };
  return { entry };
}

export function piecesOf({ entry, form, parts, bare }: Display, at: Placement): ArtPiece[] {
  if (entry.id === SHROUD) return mountedShroud(entry, at);
  const [work, ...stand] = artworkPieces(entry, at, form ?? cryptCase(entry.id));
  if (!work) return stand;
  if (entry.id === BOLTON) {
    const { frame, jubal, miriam } = bolton();
    return [{ ...work, geometry: frame }, { ...work, geometry: jubal, material: jubalGlass }, { ...work, geometry: miriam, material: miriamGlass }, ...stand];
  }
  return hung([...(parts?.map((part) => ({ ...work, matrix: work.matrix.clone().multiply(part) })) ?? [work]), ...(bare ? [] : stand)]);
}

/** An optional floor-supported hanging partition, on a mapped edge where the building has no suitable wall.
 * Its front is the hanging plane and the frame stands WALL_GAP proud of it. */
export interface GalleryPlacement extends Placement {
  readonly panel?: boolean;
}

export const PANEL_DEPTH = 0.16;

/** Exact outer dimensions of an exhibit including every supporting piece in its local frame. */
export function extent(d: Display): Box3 {
  const b = new Box3();
  for (const p of piecesOf(d, { id: d.entry.id, x: 0, z: 0, floor: 0, facing: 0 })) {
    if (!p.geometry.boundingBox) p.geometry.computeBoundingBox();
    b.union((p.geometry.boundingBox ?? new Box3()).clone().applyMatrix4(p.matrix));
  }
  return b;
}

export const panelHeight = (box: Box3): number => Math.max(2.46, box.max.y + 0.19);
export const PANEL_MARGIN = 0.12;

export function panelMatrix(display: Display, at: GalleryPlacement): Matrix4 {
  const b = extent(display);
  const size = b.getSize(new Vector3());
  const front = new Matrix4().makeRotationY(at.facing).setPosition(at.x, at.floor, at.z);
  return front.multiply(new Matrix4().makeTranslation(0, 0, -PANEL_DEPTH / 2))
    .multiply(new Matrix4().makeScale(size.x + 2 * PANEL_MARGIN, panelHeight(b), PANEL_DEPTH));
}

export interface GalleryView {
  readonly number: string;
  readonly title?: string | null;
  readonly id: number;
  readonly eye: readonly [number, number, number];
  readonly target: readonly [number, number, number];
}
