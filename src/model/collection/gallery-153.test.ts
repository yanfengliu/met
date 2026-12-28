/** Floor marks from Ame02052_01 (1,310 × 850). The 2008 image does not
 * include the Hamilton loan. See docs/research/gallery-153.md for the fit. */
import { Box3, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { cardContent } from '../../ui/art-card.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { CATALOGUE } from './catalogue.js';
import { LOANS, ON_VIEW } from './on-view.js';
import { artworkPieces, entryOf } from './place.js';
import { greekGalleriesSpace } from './spaces-b.js';

const yaw = -.04331, pitch = .05668, roll = -.00016;
function project(id: number, u: number, v: number): number {
  const p = greekGalleriesSpace.placements.find(a => a.id === id);
  if (!p) throw new Error('Missing Greek placement');
  const dx = -53.4276 - p.x, dz = -17.4462 - p.z, dy = p.floor - MAIN_FLOOR_Y - 1.5541;
  const along = dx * Math.cos(yaw) + dz * Math.sin(yaw);
  const right = dz * Math.cos(yaw) - dx * Math.sin(yaw);
  const down = along * Math.sin(pitch) - dy * Math.cos(pitch);
  const f = 1176.02 / (along * Math.cos(pitch) + dy * Math.sin(pitch));
  return Math.hypot(655 + f * (Math.cos(roll) * right + Math.sin(roll) * down) - u,
    425 + f * (Math.cos(roll) * down - Math.sin(roll) * right) - v);
}

it('recovers the long view from the north, including the orientation of the Amazon and Diadoumenos', () => {
  for (const [id, u, v] of [
    [251929, 716, 633], [253373, 1076, 772], [247173, 585, 594],
    [250556, 500, 690], [247964, 359, 654], [252973, 453, 609],
  ] as const) expect(project(id, u, v), String(id)).toBeLessThan(10);
  // The edge of the photograph cuts off the bottom of this step.
  expect(project(251838, 120, 841)).toBeLessThan(24);
  const facing = (id: number) => greekGalleriesSpace.placements.find(p => p.id === id)?.facing;
  expect(facing(251929)).toBeCloseTo(Math.PI / 2, 6);
  expect(facing(253373)).toBe(0);
  expect(facing(250556)).toBeCloseTo(Math.PI, 6);
  expect(facing(251838)).toBeCloseTo(Math.PI, 6);
});

it('identifies the loan in its card without fabricating an Open Access record', () => {
  expect(new Set(ON_VIEW.map(e => e.id)).size).toBe(CATALOGUE.length + LOANS.length);
  const work = entryOf(856959);
  expect(work.source).toMatchObject({ publication: 'Met object page', url: work.url });
  expect(work.accession).toBe('L.2023.5');
  expect(cardContent(work)).toMatchObject({
    title: 'Statue of the Capitoline Aphrodite', gallery: 'Gallery 153 · On loan',
    credit: 'Object data: The Met object page',
    url: 'https://www.metmuseum.org/art/collection/search/856959', size: 'H 198 × W 68 × D 68 cm',
  });
});

it('puts the Hamilton statue on the two stones and its paper label on the right step', () => {
  const p = greekGalleriesSpace.placements.find(a => a.id === 856959);
  if (!p) throw new Error('No Hamilton loan');
  expect(p.z).toBeCloseTo(-17.55, 5);
  expect(p.facing).toBeCloseTo(Math.PI / 2, 5);
  const [marble, base] = artworkPieces(entryOf(p.id), p);
  if (!base || !marble?.detail) throw new Error('Missing steps or carving');
  const local = base.matrix.clone().invert().multiply(marble.matrix);
  const seat = new Box3(), a = marble.geometry.getAttribute('position'), v = new Vector3();
  for (let i = 0; i < a.count; i++) {
    if (a.getY(i) <= 1e-6) seat.expandByPoint(v.fromBufferAttribute(a, i).applyMatrix4(local));
  }
  expect(seat.min.y).toBeCloseTo(1, 6);
  const axis = seat.getCenter(v);
  expect(Math.hypot(axis.x, axis.z)).toBeLessThan(.017);
  expect(seat.getSize(v).x * 1.05).toBeLessThan(.69);
  expect(seat.getSize(v).z * 1.028).toBeLessThan(.532);
  const label = new Box3(), b = base.geometry.getAttribute('position'), uv = base.geometry.getAttribute('uv');
  const drum = new Box3(), metres = new Vector3(1.05, 1.06, 1.028);
  for (let j = 0; j < b.count; j++) {
    v.fromBufferAttribute(b, j).multiply(metres);
    if (uv.getX(j) >= 1) label.expandByPoint(v);
    // Read the outer moulding above the paper and below the black band.
    else if (v.y > .82 && v.y < .951) drum.expandByPoint(v);
  }
  expect(label.min.x).toBeGreaterThan(.20);
  expect(label.min.y).toBeCloseTo(.76, 5);
  expect(label.min.z).toBeGreaterThan(drum.max.z);
  expect(drum.max.y).toBeCloseTo(.95, 4);
  expect(drum.getSize(v).x).toBeCloseTo(.80, 4);
  expect(drum.getSize(v).z).toBeCloseTo(.64, 4);
  expect(marble.matrix.elements[13]).toBeCloseTo(MAIN_FLOOR_Y + 1.06, 5);
});
