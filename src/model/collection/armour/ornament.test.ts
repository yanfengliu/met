/**
 * The etched bands' ornament tile (./ornament.ts), drawn by code at load: its bytes stated by their SHA-256, so a change to the drawing is a change
 * made on purpose and seen here, and the same on every build, since it uses only correctly rounded arithmetic and keeps no state between builds.
 * Its running kinds (0 to 3) are drawn as they were when 22973 and 22874 landed, their bytes that landing's whole tile, and filled out to the tile's
 * size; the field's four motifs (kind 4, 35739) fill blocks 5 and 6, the field's own block its ground; the scales (kinds 5 and 6) are drawn from
 * the band's place, never from the tile.
 * The far form draws a band as its ornament's mean (./roles.ts `FAR_BAND`): its tone the mean, its bitten share the mean of the patterned
 * material's weight for the bitten ground, clamp((0.98 − tone) / 0.45) (src/viewer/detail-pattern.ts), so a band seen from afar is as bright and as
 * rough as the ornament it stands for. The patterned material fades a band whose ornament a pixel cannot draw to its kind's means (./roles.ts
 * `BAND_MEAN`): the same tone and bitten share for every kind, and the mean of its gilt figure. Each kind's means are taken from what draws it: a
 * running kind's from its drawing in bytes (so 22973's and 22874's far forms keep their bytes), the field's from its motifs' blocks, the scales'
 * from `scalesAt` drawn as a block would hold them, a tongue 128 texels along by 128 across, each edge smoothed over a texel, in bytes.
 */
import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { FIELD_CELL } from './field-cell.js';
import { FIELD_BLOCK, ORNAMENT_ACROSS, ORNAMENT_ALONG, ORNAMENT_KINDS, RUNNING_ACROSS, RUNNING_ALONG, SCALE_ETCHED, ornamentTile, runningOrnaments, scalesAt } from './ornament.js';
import { BAND_MEAN, FAR_BAND, KIND } from './roles.js';

/** The tile's SHA-256 as drawn when the armour for man and horse 35739 was judged beside its photographs. */
const TILE_SHA256 = '94c1e7f7207d137995d930bbdd9cebbc0a83384a448d35b5c931c56481f11dcf';
/** The running kinds' SHA-256 as drawn when the armour of work unit 35 (22973, 22874) was judged beside its photographs: then the whole tile. */
const RUNNING_SHA256 = '7578214758cbbe952b3b3245c55549b4d4d054847d6926bce46ba098e9edab00';

const byte = (v: number): number => Math.round(Math.max(0, Math.min(1, v)) * 255);
const mean = (list: readonly number[]): number => Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 1000) / 1000;
/** The patterned material's weight for the bitten ground, and its gilt figure: smoothstep(0.5, 1) of the tone (src/viewer/detail-pattern.ts). */
const bitten = (v: number): number => Math.min(1, Math.max(0, (0.98 - v) / 0.45));
const gilt = (v: number): number => {
  const t = Math.min(1, Math.max(0, (v - 0.5) / 0.5));
  return t * t * (3 - 2 * t);
};
const means = (values: readonly number[]): { tone: number; ground: number; gilt: number } => ({ tone: mean(values), ground: mean(values.map(bitten)), gilt: mean(values.map(gilt)) });

/** Each kind's tones as what draws it holds them, 0 to 1 in steps of a byte. */
function drawnTones(): number[][] {
  const tile = ornamentTile();
  const block = ORNAMENT_ALONG * ORNAMENT_ACROSS;
  const running = Array.from(runningOrnaments(), (v) => byte(v) / 255);
  const runningBlock = RUNNING_ALONG * RUNNING_ACROSS;
  const scales = (etched: number): number[] => {
    const n = ORNAMENT_ACROSS;
    const values: number[] = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) values.push(byte(scalesAt((x + 0.5) / n, (y + 0.5) / n, 1 / n, etched).value) / 255);
    return values;
  };
  return [
    ...[0, 1, 2, 3].map((k) => running.slice(k * runningBlock, (k + 1) * runningBlock)),
    [...tile.subarray(FIELD_BLOCK * block, (FIELD_BLOCK + 2) * block)].map((v) => v / 255),
    scales(SCALE_ETCHED[0]),
    scales(SCALE_ETCHED[1]),
  ];
}

describe('the ornament tile', () => {
  it('has the bytes stated, the same on every build, its running kinds drawn as at 22973’s and 22874’s landing', () => {
    const tile = ornamentTile();
    expect(tile.length).toBe(ORNAMENT_ALONG * ORNAMENT_ACROSS * ORNAMENT_KINDS);
    expect([ORNAMENT_ALONG, ORNAMENT_ACROSS, ORNAMENT_KINDS]).toEqual([256, 128, 7]);
    expect(createHash('sha256').update(tile).digest('hex')).toBe(TILE_SHA256);
    expect(createHash('sha256').update(ornamentTile()).digest('hex'), 'a second build').toBe(TILE_SHA256);
    const running = Uint8Array.from(runningOrnaments(), byte);
    expect([RUNNING_ALONG, RUNNING_ACROSS, running.length]).toEqual([128, 64, 128 * 64 * 4]);
    expect(createHash('sha256').update(running).digest('hex'), 'the running kinds as drawn').toBe(RUNNING_SHA256);
  });

  it('fills its blocks: the running kinds bright figure on a darker ground, the field’s four motifs two to a block, eight kinds at most', () => {
    const tile = ornamentTile();
    const block = ORNAMENT_ALONG * ORNAMENT_ACROSS;
    for (const k of [0, 1, 2, 3, FIELD_BLOCK, FIELD_BLOCK + 1]) {
      const values = tile.subarray(k * block, (k + 1) * block);
      expect([Math.min(...values) < 100, Math.max(...values) > 240], `block ${String(k)}`).toEqual([true, true]);
    }
    expect([FIELD_CELL * 2, FIELD_CELL], 'two motifs a block').toEqual([ORNAMENT_ALONG, ORNAMENT_ACROSS]);
    expect(new Set(tile.subarray(KIND.field * block, (KIND.field + 1) * block)).size, 'the field’s own block its ground alone').toBe(1);
    expect(ORNAMENT_KINDS, 'the patterned material’s two vec4s of kinds').toBeLessThanOrEqual(8);
  });

  it('gives the far form each ornament’s mean tone and bitten share', () => {
    const tones = drawnTones();
    const far = Object.keys(FAR_BAND).map((ornament) => {
      const kind = (KIND as Readonly<Record<string, number>>)[ornament];
      const values = kind === undefined ? undefined : tones[kind];
      if (values === undefined) throw new Error(`The far band "${ornament}" names no ornament of the tile.`);
      const { tone, ground } = means(values);
      return [ornament, { tone, ground }];
    });
    expect(Object.fromEntries(far)).toEqual(FAR_BAND);
    expect(Object.keys(FAR_BAND).sort(), 'every ornament a far band draws').toEqual(['field', 'figure', 'roundel', 'run', 'scales', 'stacked']);
  });

  it('gives the patterned material every ornament’s mean tone, bitten share and gilt share by its kind, which the far form’s agree with', () => {
    expect(BAND_MEAN).toEqual(drawnTones().map(means));
    expect(Object.values(KIND).sort(), 'a mean for each kind the tile holds').toEqual(BAND_MEAN.map((_, kind) => kind));
    for (const [ornament, band] of Object.entries(FAR_BAND)) {
      const kind = BAND_MEAN[(KIND as Readonly<Record<string, number>>)[ornament] ?? -1];
      expect(kind && { tone: kind.tone, ground: kind.ground }, `the far form’s ${ornament} band`).toEqual(band);
    }
  });
});
