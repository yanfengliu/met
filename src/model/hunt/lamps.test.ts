/** The lamps the light tracer reads (./lamps.ts): every one inside the hall, one for each fitting drawn, all of one golden hue, and the domes' globes where the glass over them is. */
import { Color } from 'three';
import { describe, expect, it } from 'vitest';

import { MAIN, NAVE_MID_Z, SECOND } from './dims.js';
import { eyeGlassY } from './hall-domes.js';
import { BAYS, KING, SPRING } from './hall-dims.js';
import { PLATFORM_HIGH } from './hall-king-light.js';
import { BARS, GLOBES, HALL_LAMPS, KING_LAMPS, LAMP_PLAN, PENDANTS, ROWS, SPOT_PAIRS } from './lamps.js';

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

  it('are the pendants, the spotlights, the king\'s two, the bars, the cases, their floodlights, the rows on their cornices and the domes\' globes, and no others', () => {
    expect(HALL_LAMPS).toHaveLength(PENDANTS.length + 2 * SPOT_PAIRS.length + KING_LAMPS.length + BARS.length + 8 + 4 + 2 * ROWS.at.length + BAYS.length * GLOBES.ribs);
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

  it('light the seated king from two domes\' rims on the nave\'s axis, the stronger from before him, along the lines of his rails\' shadows (P1)', () => {
    // Metres that each lamp's light goes north for every metre it falls, where P1 shows the south rail's line on the platform, the north rail's on the floor and its fainter one on the platform.
    for (const [lamp, height, slopes] of [[0, PLATFORM_HIGH, [0.654]], [0, 0, [0.88]], [1, PLATFORM_HIGH, [-0.267]]] as const) {
      const { x, y, z } = KING_LAMPS[lamp];
      expect(z).toBe(NAVE_MID_Z);
      const rail = lamp === 0 && height > 0 ? KING.south : KING.north;
      for (const slope of slopes) expect(Math.abs((rail - x) / (y - MAIN - height) - slope)).toBeLessThan(0.07);
    }
    expect(KING_LAMPS[0].lumens).toBeGreaterThan(2 * KING_LAMPS[1].lumens);
    // Their pools reach past the platform on every side, and the page draws them itself.
    for (const { x, y, z, aim = [0, 0, 0], angle = 0, live, fades } of KING_LAMPS) {
      expect(Math.hypot(aim[0] - x, aim[1] - y, aim[2] - z) * Math.tan(angle)).toBeGreaterThan(KING.north - KING.south);
      expect([live, fades]).toEqual([true, true]);
    }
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
