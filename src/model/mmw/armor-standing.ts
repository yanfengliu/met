/**
 * The Arms and Armor Court's standing armours that the kit has no form of their own for (../collection/spaces-a.ts): each shown by the far form of the kit's
 * Italian armour 22973, an armour of the same kind and years, brought to its record's height and to the colour of its metal, on a disc in a case all of
 * glass, as the court's photographs of 2025 show its armours (docs/research/interior-images.md #P7, #104 and #105).
 */
import { BufferGeometry, Matrix4, MeshStandardMaterial } from 'three';

import { armourFarGeometry, armourProxyMatrix } from '../collection/armour/far.js';
import { unitBox } from '../collection/kinds.js';
import { artworkPieces } from '../collection/place.js';
import type { ArtPiece, Placement } from '../collection/place.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { sheet } from '../lib/sheet.js';
import { BASE, PAINT, tinted } from './armor-cases.js';
import { drawnOnce } from './armor-mesh.js';
import type { P3 } from './armor-mesh.js';

const KIN = 22973;
const KIN_HEIGHT = 1.765;
const SIDE = 1.1;
const TOP = 2.5;
const CHERRY: P3 = [0.36, 0.13, 0.045];

/** The bases of the court's cases, their colours on their instances. */
export const caseBase = new MeshStandardMaterial({ name: 'mmwCaseBase', roughness: 0.5 });

/** The kit's far form again, on the same buffers: these instances have colours and the armour itself has none, so they are a mesh of their own. */
const kin = (): BufferGeometry => drawnOnce('kin', () => {
  const far = armourFarGeometry(KIN);
  const geometry = new BufferGeometry();
  for (const [name, attribute] of Object.entries(far.attributes)) geometry.setAttribute(name, attribute);
  geometry.setIndex(far.getIndex());
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return sheet(geometry);
});

const box = (at: Placement, y: number, w: number, h: number): Matrix4 => new Matrix4().makeScale(w, h, w).setPosition(at.x, at.floor + y, at.z);

/** An armour in its case, its steel's colour times `tint` (linear light). */
export const cased = (tint: P3) => (entry: PlaceholderEntry, at: Placement): ArtPiece[] => {
  const size = entry.size.h / KIN_HEIGHT;
  const stand = new Matrix4().makeRotationY(at.facing).setPosition(at.x, at.floor + BASE.height, at.z).multiply(new Matrix4().makeScale(size, size, size));
  return [
    { geometry: unitBox(), role: 'proxy', matrix: stand.clone().multiply(armourProxyMatrix(KIN)) },
    { geometry: kin(), role: 'armour', matrix: stand, colour: tinted(tint) },
    { geometry: unitBox(), role: 'plinth', matrix: box(at, 0, SIDE - 0.14, BASE.toe), colour: PAINT.rgb },
    { geometry: unitBox(), role: 'plinth', matrix: box(at, BASE.toe, SIDE, BASE.height - BASE.toe), colour: PAINT.rgb },
    { geometry: unitBox(), role: 'glass', matrix: box(at, BASE.height, SIDE - 0.06, TOP - BASE.height) },
  ];
};

/** An object in the collection's own case, on a pedestal of the cherry wood beside the court's middle doors. */
export function onCherry(entry: PlaceholderEntry, { id, x, z, floor, facing }: Placement): ArtPiece[] {
  return artworkPieces(entry, { id, x, z, floor, facing }).map((piece) => (piece.role === 'plinth' ? { ...piece, colour: CHERRY } : piece));
}
