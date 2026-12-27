/**
 * Hunt facade, the order: four pedestals (./pier-parts.ts), one under each column pair, then the eight colossal Corinthian columns with the fluted pilasters behind them.
 * Evidence: S7 (Schneider 2019) at 1:1 for the pair spacing (0.225 bay), the pedestals (1.65 m tall) and the column (1.5 m, 12.75 m);
 * S9 (Epicgenius 2023 frame 30) for the pilasters behind the columns and their capitals.
 */
import type { StepDef } from '../../build/types.js';
import { palette } from '../palette.js';
import { HUNT_COLUMN_DIAMETER_LOWER, HUNT_COLUMN_DIAMETER_UPPER, HUNT_COLUMN_HEIGHT } from '../frame.js';
import {
  COLUMN_X,
  COLUMN_Z,
  LANDING,
  PAIR_X,
  PEDESTAL_TOP_Y,
  PILASTER_P,
  PILASTER_W,
  WALL_Z,
} from './dims.js';
import { greatColumn, greatPilaster } from './column-parts.js';
import { pedestal } from './pier-parts.js';
import { at } from './shapes.js';

/** Quarter turns of each column, south to north: the four sides of a capital are worn differently, so no two that are seen together look alike. */
const QUARTERS = [0, 2, 1, 3, 2, 0, 3, 1] as const;

export const orderSteps: readonly StepDef[] = [
  {
    id: 'hunt-pedestals',
    chapter: 'hunt-1902',
    year: '1899',
    title: 'Set the four column pedestals',
    detail: 'A pedestal for each pair of columns stands on the landing: a moulded base course, a die of two courses and the plinths’ course, with a small pedestal between for the niche.',
    build(kit) {
      for (const x of PAIR_X) kit.add(pedestal(), palette.limestone, at(x, LANDING, WALL_Z));
    },
  },
  {
    id: 'hunt-columns',
    chapter: 'hunt-1902',
    year: '1900',
    title: 'Raise the eight Corinthian columns',
    detail: 'Eight fluted Corinthian columns, 12.75 m tall, rise in four coupled pairs, each with a fluted pilaster on the wall behind it.',
    build(kit) {
      const column = greatColumn(HUNT_COLUMN_DIAMETER_LOWER, HUNT_COLUMN_DIAMETER_UPPER, HUNT_COLUMN_HEIGHT);
      const pilaster = greatPilaster(PILASTER_W, HUNT_COLUMN_HEIGHT, PILASTER_P);
      COLUMN_X.forEach((x, k) => {
        kit.add(column, palette.limestone, at(x, PEDESTAL_TOP_Y, COLUMN_Z, ((QUARTERS[k] ?? 0) * Math.PI) / 2));
        kit.add(pilaster, palette.limestone, at(x, PEDESTAL_TOP_Y, WALL_Z));
      });
    },
  },
];
