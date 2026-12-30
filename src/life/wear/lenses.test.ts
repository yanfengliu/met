/** A clear pair used to look like empty frames. Compare the lens passed to the shader against the actual rim on every head. */
import { expect, it } from 'vitest';
import { SLOTS } from '../draw/slots.js';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { LOOK, writeLook } from '../cast/guise.js';
import { headFrame } from '../body/head.js';
import { figureOf } from './figures.js';
import { glassesPart } from './hats.js';

it('fits a clear lens to the inside edge of each round and rectangular frame', () => {
  const visitor = company().members[0]?.guise;
  if (!visitor) throw Error('Missing visitor');
  const row = new Float32Array(LOOK * 8).fill(-1);
  for (const head of Object.keys(FACES) as (keyof typeof FACES)[]) {
    const { eyes, scale } = headFrame(figureOf(FACES[head].figure).body);
    for (const pair of ['round', 'clear', 'dark', undefined] as const) {
      const parts = pair ? ['glasses.' + pair + '.' + head] : [];
      writeLook({ ...visitor, face: head, parts }, row, LOOK * 4);
      const at = LOOK * 4 + 8 * (SLOTS + 1);
      const [w, h, z, p] = row.slice(at, at + 4);
      expect(row[LOOK * 4 - 1]).toBe(-1);
      // Three more texels follow the lens. Check the last one on both
      // bare faces and glasses so it cannot overwrite the next visitor.
      const f = FACES[head].face;
      expect(row.length - at).toBe(16);
      expect(row.slice(at + 12)).toEqual(new Float32Array([f.cornerRise, f.balance, f.lidFold, f.young]));
      if (!pair || pair === 'dark') {
        expect(Array.from(row.slice(at, at + 4))).toEqual([0, 0, 0, 0]);
        continue;
      }
      if (!w || !h || !z || !p) throw Error('Missing lens');
      const mesh = glassesPart(pair, FACES[head].face, eyes, scale)[0];
      if (!mesh) throw Error('Missing frame');
      const k = 1000 / scale;
      let worst = 0;
      // The first loop of the near rim is the outside edge of the 1.5 mm wire.
      for (let j = 0; j < 24; j++) {
        const i = mesh.index[6 * j] ?? -1;
        const x = k * (mesh.position[3 * i] ?? NaN);
        const y = k * ((mesh.position[3 * i + 1] ?? NaN) - eyes[1]);
        const depth = k * ((mesh.position[3 * i + 2] ?? NaN) - z);
        const u = (x - 34.5) / (w + 1.5), v = (y + 2 - 1.6 * u) / (h + 1.5);
        const edge = Math.abs(u) ** p + Math.abs(v) ** p;
        worst = Math.max(worst, Math.abs(edge - 1), Math.abs(depth + 0.0035 * x * x - 0.018 * y));
      }
      expect(worst).toBeLessThan(0.001);
    }
  }
});
