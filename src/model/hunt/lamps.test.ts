/** The lamps the light tracer reads (./lamps.ts): every one inside the hall, one for each fitting drawn, all of one golden hue, and the domes' globes where the glass over them is. */
import { Color, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { MAIN, SECOND } from './dims.js';
import { eyeGlassY } from './hall-domes.js';
import { BAYS, KING, SPRING } from './hall-dims.js';
import { BARS, GLOBES, HALL_LAMPS, KING_BEAM, LAMP_PLAN, PENDANTS, ROWS, SPOT_PAIRS } from './lamps.js';

describe('the Great Hall’s lamps', () => {
  it('stand inside the hall, over head height and under its vaults', () => {
    for (const { x, y, z, lumens, radius } of HALL_LAMPS) {
      expect(Math.abs(x)).toBeLessThan(LAMP_PLAN.x);
      expect(z).toBeGreaterThan(LAMP_PLAN.west);
      expect(z).toBeLessThan(LAMP_PLAN.east);
      expect(y).toBeGreaterThan(y < SECOND ? MAIN + 2.2 : SECOND + 1.9);
      expect(y).toBeLessThan(eyeGlassY());
      expect(lumens).toBeGreaterThan(0);
      expect(radius).toBeGreaterThan(0);
    }
  });

  it('are the pendants, the spotlights, the king\'s beam, the bars, the cases, their floodlights, the rows on their cornices and the domes\' globes, and no others', () => {
    expect(HALL_LAMPS).toHaveLength(PENDANTS.length + 2 * SPOT_PAIRS.length + 1 + BARS.length + 8 + 4 + 2 * ROWS.at.length + BAYS.length * GLOBES.ribs);
    const [globes, low] = [HALL_LAMPS.filter(({ y }) => y === SPRING + GLOBES.y), HALL_LAMPS.filter(({ y }) => y < SPRING + GLOBES.y)];
    const sum = (lamps: typeof HALL_LAMPS): number => lamps.reduce((all, { lumens }) => all + lumens, 0);
    // The globes hang a hand's breadth under the glass, and all the lamps together stay under what a hall of 1,900 square metres is lit with: 150 lumens a square metre.
    expect(eyeGlassY() - SPRING - GLOBES.y).toBeGreaterThan(0.1);
    expect(eyeGlassY() - SPRING - GLOBES.y).toBeLessThan(0.6);
    expect(sum(globes) + sum(low)).toBeLessThan(150 * 1900);
  });

  it('are of one golden hue, half again as red as daylight and about half as blue (P2)', () => {
    for (const { colour } of HALL_LAMPS) {
      const c = new Color(colour);
      expect(c.r / c.g).toBeGreaterThan(1.4);
      expect(c.r / c.g).toBeLessThan(1.8);
      expect(c.b / c.g).toBeGreaterThan(0.25);
      expect(c.b / c.g).toBeLessThan(0.5);
    }
  });

  it('light the seated king steeply from over his right side, so that his shoulders and his lap shine and his breast stays dark (P2)', () => {
    const [x, y, z] = KING_BEAM.aim ?? [0, 0, 0];
    const way = new Vector3(KING_BEAM.x - x, KING_BEAM.y - y, KING_BEAM.z - z);
    expect(way.length() * Math.tan(KING_BEAM.angle ?? 0)).toBeGreaterThan(KING.half);
    way.normalize();
    expect(way.y).toBeGreaterThan(0.95);
    // He faces south, so his right is the west, and what comes from the north does not reach his breast.
    expect(way.x).toBeGreaterThan(0);
    expect(way.z).toBeLessThan(0);
    expect(KING_BEAM.live).toBe(true);
  });

  it('throw their beams toward the place they look at', () => {
    for (const { x, y, z, aim, angle } of HALL_LAMPS) {
      if (aim === undefined) continue;
      expect(Math.hypot(aim[0] - x, aim[1] - y, aim[2] - z)).toBeGreaterThan(1);
      expect(angle).toBeGreaterThan(0.07);
      expect(angle).toBeLessThan(Math.PI / 2);
    }
  });
});
