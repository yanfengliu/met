/**
 * What the numbered galleries have beside their works: oak benches along the middle of the larger rooms (interior-images.md #192), a room's text by its door
 * (./room-texts.ts), and beside each picture a card. Where the benches stand is worked out with the hang (npm run met-place); a card's place follows from its picture's.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { core } from '../core/materials.js';
import { MeshBuilder } from '../lib/index.js';
import { BOARD, TREASURE } from '../medieval/byzantine.js';
import { FLOOR } from '../medieval/tones.js';
import { DECK } from '../medieval/works.js';
import { GALLERY_BENCHES } from './placements.js';
import { roomFinish } from './room-material.js';
import { doorsOf, sidesOf } from './room-openings.js';
import { FACE, turned } from './room-shapes.js';
import { KIND, code, paintRow } from './room-table.js';
import { roomTexts } from './room-texts.js';
import { BENCH } from './room-types.js';
import { CARD, frameHalf, tableCards, trimWidth, wallCards, type WallCard } from './wall-cards.js';

/** A bench along X. The seat and both legs are solids so that a low orbit and a section show the joinery. */
const BENCH_SHAPE: BufferGeometry = (() => {
  const b = new MeshBuilder();
  const [end, half, under] = [BENCH.length / 2, BENCH.depth / 2, BENCH.height - BENCH.thick];
  b.box([-end, under, -half], [end, BENCH.height, half]);
  for (const side of [-1, 1]) {
    const x = side * (end - BENCH.inset);
    b.box([x - BENCH.leg / 2, 0, -half + BENCH.in], [x + BENCH.leg / 2, under, half - BENCH.in]);
  }
  return b.build();
})();

function benches(kit: Kit): void {
  for (const [, x, z, floor, alongX] of GALLERY_BENCHES) kit.add(BENCH_SHAPE, core.galleryOak, turned(x, floor, z, alongX === 1 ? 0 : 1, 1, 1, 1));
}

/** Measure from the frame toward the reader's right to the nearest corner, door trim or other frame. */
function cardOffset({ entry, at }: WallCard, others: readonly WallCard[]): number {
  const x = Math.abs(Math.sin(at.facing)) > 0.5;
  const side = Math.round(x ? Math.sin(at.facing) : Math.cos(at.facing));
  const dir = x ? -side : side;
  const [axis, plane, u] = x ? ['x', at.x, at.z] as const : ['z', at.z, at.x] as const;
  const front = plane + side * CARD.off;
  const half = frameHalf(entry);
  const end = u + dir * half;
  let space = Infinity;
  function limit(edge: number): void {
    const distance = (edge - end) * dir;
    if (distance > 0) space = Math.min(space, distance);
  }
  for (const wall of sidesOf(entry.gallery)) {
    if (wall.axis !== axis) {
      if (wall.from < front && front < wall.to) {
        limit(wall.finish);
        limit(wall.back);
      }
    } else if (wall.side === side && Math.abs(wall.finish - plane) < 0.02 && wall.from < end && end < wall.to) {
      limit(dir > 0 ? wall.to : wall.from);
    }
  }
  for (const door of doorsOf(entry.gallery)) {
    if (door.axis === axis && door.side === side && Math.abs(door.finish - plane) < 0.02) {
      limit((dir > 0 ? door.from : door.to) - dir * trimWidth(entry.gallery));
    }
  }
  for (const other of others) {
    const b = other.at;
    if (at !== b && at.facing === b.facing && Math.abs((x ? b.x : b.z) - plane) < 0.03) limit((x ? b.z : b.x) - dir * frameHalf(other.entry));
  }
  const gap = space - CARD.width - CARD.clear;
  return half + (gap >= CARD.beside ? CARD.beside : gap >= 0.12 ? 0.12 : CARD.close) + CARD.width / 2;
}

function cards(kit: Kit): void {
  const byRoom = new Map<string, WallCard[]>();
  for (const card of wallCards()) {
    const name = card.entry.gallery;
    const group = byRoom.get(name);
    if (group) group.push(card);
    else byRoom.set(name, [card]);
  }
  for (const [row, card] of wallCards().entries()) {
    const { at, entry } = card;
    const [sin, cos] = [Math.round(Math.sin(at.facing)), Math.round(Math.cos(at.facing))];
    const out = cardOffset(card, byRoom.get(entry.gallery) ?? []);
    const quarter = sin > 0 ? 1 : sin < 0 ? 3 : cos > 0 ? 0 : 2;
    kit.add(FACE, roomFinish, turned(at.x + cos * out + sin * CARD.off, at.floor + CARD.middle - CARD.height / 2, at.z - sin * out + cos * CARD.off, quarter, CARD.width, CARD.height, 1), code(paintRow('white'), KIND.card, row, 0));
  }
}

/** Five cards per board, leaning with the glass case's two reading slopes and standing 2 mm proud. */
function treasureLabels(kit: Kit): void {
  const { run, rise } = BOARD, length = Math.hypot(run, rise), c = rise / length, s = run / length;
  const start = (length - CARD.height) / 2, lift = 0.002, count = 5;
  const y = FLOOR + DECK.table - BOARD.drop + c * start + s * lift;
  const z = TREASURE.z - TREASURE.deep / 2 + BOARD.inset + s * start - c * lift;
  const span = (TREASURE.wide / 2 - BOARD.end - BOARD.middle) / count;
  for (const i of tableCards().keys()) {
    const x = TREASURE.x + (i < count ? 1 : -1) * (BOARD.middle + (i < count ? count - i - 0.5 : i - count + 0.5) * span);
    const matrix = new Matrix4().set(
      -CARD.width, 0, 0, x,
      0, CARD.height * c, s, y,
      0, CARD.height * s, -c, z,
      0, 0, 0, 1,
    );
    kit.add(FACE, roomFinish, matrix, code(paintRow('white'), KIND.card, wallCards().length + i, 0));
  }
}

export const galleryFittingsStep: StepDef = {
  id: 'galleries-objects-fittings',
  chapter: 'koch-plaza-2014',
  requiresCompleteBuilding: true,
  year: '2023',
  title: 'Benches and labels in the numbered galleries',
  detail: 'Oak benches along the middle of the larger rooms, a card beside each picture, and a room’s text on the wall by its door.',
  build(kit: Kit) {
    benches(kit);
    cards(kit);
    treasureLabels(kit);
    roomTexts(kit);
  },
};
