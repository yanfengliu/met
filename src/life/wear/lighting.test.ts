/** On the steps a lifted knee leaves the other trouser leg in full sun. The moving leg casts its own shadow in draw/shade.ts. */
import { expect, it } from 'vitest';
import { SHEET_H, SHEET_W } from '../draw/atlas.js';
import { makeBottom } from './wardrobe.js';

it('leaves the inside of each trouser leg open to light when the knees part', () => {
  for (const name of ['chinosM', 'jeansW'] as const) {
    const { meshes, sheet } = makeBottom(name, 0)(true);
    expect(meshes).toHaveLength(3);
    for (const [level, mesh] of meshes.entries()) for (const side of [-1, 1]) {
      const where = `${name}, mesh ${String(level)}, side ${String(side)}`;
      let inward = 0, open = 0;
      for (let i = 0; i < mesh.position.length / 3; i++) {
        const x = mesh.position[3 * i] ?? 0, y = mesh.position[3 * i + 1] ?? 0;
        if (side * x <= 0 || y < 0.3 || y > 0.7 || mesh.kind[4 * i + 3] !== 1) continue;
        const u = Math.floor((mesh.chart[2 * i] ?? 0) * SHEET_W / 65535);
        const v = Math.floor((mesh.chart[2 * i + 1] ?? 0) * SHEET_H / 65535);
        const at = 4 * (v * SHEET_W + u);
        if (side * ((sheet.facing[at] ?? 128) / 127.5 - 1) >= -0.8) continue;
        inward++;
        // At 60 degrees to the normal, dent in draw/surface-shader.ts keeps half
        // the direct light if the open fraction reaches sqrt(1/2). Allow a quarter in folds.
        if ((sheet.facing[at + 3] ?? 0) / 255 >= Math.SQRT1_2) open++;
      }
      expect(inward, where).toBeGreaterThan(0);
      expect(open, where).toBeGreaterThanOrEqual(0.75 * inward);
    }
  }
});
