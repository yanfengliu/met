/** The lamps the light tracer reads (./lamps.ts): every one inside the hall, one for each fitting drawn, and near enough to white that the stone keeps its own colour. */
import { Color } from 'three';
import { describe, expect, it } from 'vitest';

import { MAIN, SECOND } from './dims.js';
import { SPRING } from './hall-dims.js';
import { BARS, HALL_LAMPS, LAMP_PLAN, PENDANTS, ROWS, SPOT_PAIRS } from './lamps.js';

describe('the Great Hall’s lamps', () => {
  it('stand inside the hall, over head height and under its vaults', () => {
    for (const { x, y, z, lumens, radius } of HALL_LAMPS) {
      expect(Math.abs(x)).toBeLessThan(LAMP_PLAN.x);
      expect(z).toBeGreaterThan(LAMP_PLAN.west);
      expect(z).toBeLessThan(LAMP_PLAN.east);
      expect(y).toBeGreaterThan(y < SECOND ? MAIN + 2.2 : SECOND + 1.9);
      expect(y).toBeLessThan(SPRING + 7);
      expect(lumens).toBeGreaterThan(0);
      expect(radius).toBeGreaterThan(0);
    }
  });

  it('are the pendants, the spotlights, the bars, the cases, their floodlights and the rows on their cornices, and no others', () => {
    expect(HALL_LAMPS).toHaveLength(PENDANTS.length + 2 * SPOT_PAIRS.length + BARS.length + 8 + 4 + 2 * ROWS.at.length);
    const total = HALL_LAMPS.reduce((sum, lamp) => sum + lamp.lumens, 0);
    // By day the domes lead: the photographs show the lamps' light only where daylight does not come.
    expect(total).toBeLessThan(60_000);
  });

  it('throw their beams toward the place they look at, and are nearly white but for the cases', () => {
    const yellow = HALL_LAMPS.filter(({ colour }) => {
      const c = new Color(colour);
      return c.r / c.g > 1.16;
    });
    expect(yellow).toHaveLength(8);
    for (const { x, y, z, aim, angle } of HALL_LAMPS) {
      if (aim === undefined) continue;
      expect(Math.hypot(aim[0] - x, aim[1] - y, aim[2] - z)).toBeGreaterThan(1);
      expect(angle).toBeGreaterThan(0.1);
      expect(angle).toBeLessThan(Math.PI / 2);
    }
  });
});
