/**
 * The plan of the Egyptian galleries in the McKim, Mead & White wings (floor map 1, galleries 102 to 138): which of the wings' walls and floors are theirs,
 * and the lighter partitions the map draws between their rooms, in world metres (docs/research/interior.md, "Plan source"; read off the map to 5 cm).
 */
import { MAP_WALLS } from '../mmw/plan-data.js';
import type { PlanBlock, PlanLevel, Seg } from '../mmw/plan-data.js';
import type { Rect } from '../mmw/wings.js';

/** Gallery 130 and the room of reliefs before it: the one part of the Morgan wing's main floor that is Egyptian. */
const STUDY: Rect = [103.2, -51.75, 114.35, -41.3];
/** The slabs of the main floor that are laid in their granite: all of the link, the end pavilion as far as the walk beside the Temple of Dendur, and gallery 130 with the lobby before it. */
export const GRANITE: readonly Rect[] = [[49.4, -38.5, 88.6, -3.2], [88.6, -35.75, 118, -3.2], [118, -35.75, 151.93, -3.2], [89.8, -3.2, 151.93, 8.65], [103.2, -51.75, 114.35, -35.75]];
const BLOCKS: readonly PlanBlock[] = ['north-e', 'north-h'];

/** Whether the wall of `block` on `level` with its middle at (x, z) is an Egyptian gallery's, which raises it itself (./rooms.ts). The wall on the walk beside the temple is not. */
export function egyptian(block: PlanBlock, level: PlanLevel, x: number, z: number): boolean {
  if (level !== '1') return false;
  return (BLOCKS.includes(block) && z > -35.7) || (block === 'north-f' && x > STUDY[0] - 0.1 && x < STUDY[2] + 0.1 && z > STUDY[1] - 0.1);
}

/** The building's own walls in them, on their middles. */
export const WALLS: readonly Seg[] = (['north-e', 'north-h', 'north-f'] as const).flatMap((block) => (MAP_WALLS[block]['1'] ?? []).filter(([x0, z0, x1, z1]) => egyptian(block, '1', (x0 + x1) / 2, (z0 + z1) / 2)));

/** The map's partitions, on their middles, with its doors left out between them. */
export const PARTITIONS: readonly Seg[] = [
  // Between the rooms along Fifth Avenue, 103 to 114; the way from 104 on is wider than the map's door, for the walk to gallery 132 cuts its corner.
  [89.77, -10.72, 89.77, -7.55], [89.77, -5.22, 89.77, -3.2],
  [100.3, -10.72, 100.3, -9.4], [100.3, -6.17, 100.3, -3.33],
  [108.45, -10.72, 108.45, -7.98], [108.45, -6.25, 108.45, -3.33],
  [116, -10.9, 116, -3.33], [123.35, -10.9, 123.35, -3.33], [130.64, -10.9, 130.64, -3.33], [135.83, -13.67, 135.83, -3.33],
  [100.53, -11, 101.95, -11], [103.72, -11, 110.19, -11], [111.95, -11, 132.36, -11], [134.13, -11, 135.73, -11],
  // Between those on the pavilion's front, 105 to 110.
  [107.13, -2.87, 107.13, 8.6], [118.1, -2.87, 118.1, 1.7], [134.75, -2.87, 134.75, -1.57],
  // Round the galleries of the New Kingdom and after it, 118 to 127.
  [140.33, -14, 145.11, -14], [146.93, -14, 151.9, -14], [140.33, -20.5, 145.12, -20.5], [146.94, -20.5, 151.9, -20.5],
  [142.1, -30.62, 148.55, -30.62], [148.55, -33.57, 148.55, -30.72],
  [131.9, -28.09, 131.9, -14.13], [131.9, -31.82, 131.9, -30.26], [132, -18.36, 136.9, -18.36], [138.7, -18.36, 139.87, -18.36],
  [108.68, -21.5, 118, -21.5], [118, -27.5, 118, -21.6], [110.56, -27.5, 118.1, -27.5], [122.55, -21.5, 131.8, -21.5], [122.53, -27.5, 122.53, -21.6], [122.43, -27.5, 129.91, -27.5],
  // Behind the Roman and Ptolemaic ones, 133 to 137, with the way on to the Arms and Armor galleries, and between them.
  [49.4, -32.15, 53.5, -32.15], [55.3, -32.15, 65.59, -32.15], [69.08, -32.15, 103.2, -32.15],
  [55.25, -32.05, 55.25, -29.97], [55.25, -28.3, 55.25, -26.28], [79.45, -32.05, 79.45, -30], [79.45, -28.24, 79.45, -26.28], [89.77, -32.05, 89.77, -30.03], [89.77, -28.26, 89.77, -24.63],
];
