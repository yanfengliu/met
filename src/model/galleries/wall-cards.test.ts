/** The slot a visitor sees on the wall must still mean the work to its left, even after reordering a hang. */
import { expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import { frameBorder } from '../collection/place.js';
import { plainText } from '../collection/plain-text.js';
import { labelled, labelText } from './case-labels.js';
import { COLS, LINES, ROWS, WIDTH } from './case-type.js';
import { GALLERY_OBJECTS } from './objects.js';
import { PLACED } from './placed.js';
import { galleryFittingsStep } from './room-fittings.js';
import { roomFinish } from './room-material.js';
import { wallCards } from './wall-cards.js';

it('puts each wall card beside its own work and sets the record for that work', () => {
  const source = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
  const hung = new Map(PLACED.map((p) => [p.id, p]));
  const cards = wallCards(), words = labelText().slice(labelled.length);
  const seen = new Set<number>(), wrong: number[] = [];
  for (const { matrix: { elements: m }, material, colour } of collectStep(galleryFittingsStep).pieces) {
    if (material !== roomFinish || colour?.[2] !== 0) continue;
    const index = Math.fround(colour[1]) * 2 ** 24;
    const card = cards[index];
    if (!card) throw new Error('No wall label at row ' + String(index));
    const { entry } = card;
    const at = hung.get(entry.id), record = source.get(entry.id);
    if (!at || at.panel || !record) throw new Error('No wall work for label ' + String(entry.id));
    const dx = m[12] - at.x, dz = m[14] - at.z;
    const sin = Math.sin(at.facing), cos = Math.cos(at.facing);
    const half = entry.size.w / 2 + (entry.kind === 'frame' ? frameBorder(entry) : 0);
    const expected = plainText([record.maker, record.title, record.date, record.medium, record.accession].join(' ')).normalize();
    if (seen.has(entry.id) || words[index]?.join(' ').replace(/\s+/gu, ' ').trim() !== expected
        || Math.abs(dx * cos - dz * sin - half - .3) > .0001 || Math.abs(dx * sin + dz * cos - .006) > .0001
        || Math.abs(m[13] + m[5] / 2 - at.floor - 1.36) > .0001 || Math.abs(m[8] - sin) > .0001 || Math.abs(m[10] - cos) > .0001) wrong.push(entry.id);
    seen.add(entry.id);
  }
  expect(wrong).toEqual([]);
  expect(seen.size).toBeGreaterThan(900);
  expect(seen.size).toBe(words.length);
  expect(words[cards.findIndex(({ entry }) => entry.id === 436535)]).toEqual(['Vincent van Gogh', 'Wheat Field with Cypresses', '1889   Oil on canvas', '1993.132']);
});

it('fits both settings and the shared alphabet into WebGL 2 textures', () => {
  const glyphs = new Set(['T…', 'B…']);
  for (const rows of labelText()) {
    for (const [i, line] of rows.entries()) for (const [glyph] of line.matchAll(/\P{M}\p{M}*/gu)) glyphs.add((i === 0 ? 'T' : 'B') + glyph);
  }
  expect(glyphs.size).toBeLessThan(COLS * ROWS);
  expect(Math.max(labelled.length, wallCards().length, WIDTH * LINES)).toBeLessThanOrEqual(2048);
});
