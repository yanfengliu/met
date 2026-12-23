/** The supports of the numbered galleries. The card keeps the record's measurements, including its estimated axes. */
import { Box3, Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { canvas } from '../collection/kinds.js';
import { artworkPieces } from '../collection/place.js';
import type { ArtPiece, Placement } from '../collection/place.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { egyptianWork } from '../egypt/works.js';
import { facade, PERNEB, TOMB } from './perneb.js';
import { CHAPEL, RAEMKAI } from './raemkai.js';
import { wallWork } from './wall-work.js';
import { ceramicOf } from './ceramics.js';
import { furnitureOf } from './furniture.js';
import { LION_CUB, lionCub } from './lion-cub.js';
import { sardis } from './sardis.js';
import { FOOT, PLATFORM, SARDIS } from './sardis-plan.js';

export interface Display {
  readonly entry: PlaceholderEntry;
  readonly form?: BufferGeometry;
  /** Where the form's pieces stand in its unit box, when it does not fill that box itself. */
  readonly parts?: readonly Matrix4[];
}

/** The fallback for an unfamiliar object name in the generated data is a block. Show furniture on its feet
 * and works on paper in frames. An estimated block depth is replaced by the depth of a mounting board. */
export function displayOf(entry: PlaceholderEntry): Display {
  if (entry.id === SARDIS) {
    const size = { h: entry.size.h + FOOT, w: PLATFORM, d: PLATFORM };
    return { entry: { ...entry, size, display: 'floor' }, form: sardis() };
  }
  if (entry.id === LION_CUB) return { entry, form: lionCub() };
  if (entry.id === RAEMKAI) return { entry, form: canvas(), parts: CHAPEL };
  if (entry.id === PERNEB) return { entry: { ...entry, display: 'floor', size: TOMB }, form: facade() };
  const egyptian = egyptianWork(entry);
  if (egyptian) return egyptian;
  const furniture = furnitureOf(entry);
  if (furniture) return { entry: entry.display === 'vitrine' ? entry : { ...entry, display: 'floor' }, form: furniture };
  const vessel = ceramicOf(entry);
  if (vessel) return { entry, form: vessel };
  if (wallWork(entry)) {
    const size = entry.sizeFrom.d === 'estimate' ? { ...entry.size, d: 0.025 } : entry.size;
    return { entry: { ...entry, kind: 'frame', display: 'wall', size } };
  }
  return { entry };
}

export function piecesOf({ entry, form, parts }: Display, at: Placement): ArtPiece[] {
  const [work, ...stand] = artworkPieces(entry, at, form);
  if (!work) return stand;
  return [...(parts?.map((part) => ({ ...work, matrix: work.matrix.clone().multiply(part) })) ?? [work]), ...stand];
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
