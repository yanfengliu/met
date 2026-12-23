/** The gallery floor and the two levels of the sculpture court. Work only
 * from the installed forms so a change to a pedestal moves its shadow too. */
import type { BufferGeometry, Matrix4 } from 'three';

import { collectStep } from '../../build/kit.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { installDiana } from '../roche-north/figures.js';
import { CENTRES, courtStandards } from '../roche-north/standards.js';
import { stepArtworks } from './place.js';
import type { Caster, FloorRect, Installation } from './sculpture/paving-shade.js';
import { engelhardSpace } from './spaces-a.js';
import { greekGalleriesSpace } from './spaces-b.js';

export type FloorRoom = 'court' | 'greek';
export const FLOOR_ROOMS: readonly FloorRoom[] = ['court', 'greek'];
export const BOUNDS: Readonly<Record<FloorRoom, FloorRect>> = {
  greek: { x: -90, z: -24, width: 1344, height: 416 },
  court: { x: 53, z: -131, width: 1344, height: 1184 },
};

/** A piece as the numbers its shade is worked out from. */
export function caster({ geometry, matrix }: { readonly geometry: BufferGeometry; readonly matrix: Matrix4 }): Caster {
  const index = geometry.getIndex()?.array;
  const position = geometry.getAttribute('position').array;
  if (!(index instanceof Uint16Array || index instanceof Uint32Array) || !(position instanceof Float32Array)) throw new Error('Expected indexed floor caster.');
  return { position, index, matrix: matrix.toArray() };
}

function courtFurniture(): Installation[] {
  const { pieces } = collectStep({
    id: 'light', title: 'Court stone and bronze', chapter: 'site',
    build(kit) { installDiana(kit); courtStandards(kit); },
  });
  const diana = pieces.filter(piece => piece.tag?.id === '11998');
  const point = diana[0]?.matrix.elements;
  if (!point) throw new Error('Missing Diana');
  const floor = MAIN_FLOOR_Y;
  return [
    { x: point[12], z: point[14], floor, facing: -Math.PI / 2, pieces: diana.map(caster) },
    ...CENTRES.map(([x, z]) => ({
      x, z, floor, facing: -Math.PI / 2,
      pieces: pieces.filter(p => p.material.name === 'rn-hunt-bronze' && Math.abs(p.matrix.elements[14] - z) < .01).map(caster),
    })),
  ];
}

export function installations(key: FloorRoom): readonly Installation[] {
  const court = key === 'court';
  const room = court ? engelhardSpace : greekGalleriesSpace;
  const batch = stepArtworks(room);
  const works: Installation[] = [];
  room.placements.forEach((placement, i) => {
    if (placement.id === 12547 || placement.id === 11477) return;
    const pieces = batch.pieces[i]?.filter(p => p.role === 'object' || p.role === 'plinth') ?? [];
    works.push({ x: placement.x, z: placement.z, floor: placement.floor, facing: placement.facing, pieces: pieces.map(caster) });
  });
  if (court) works.push(...courtFurniture());
  return works;
}
