/** The slot a visitor sees on the wall must still mean the work to its left, even after reordering a hang. */
import { expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import { frameBorder } from '../collection/place.js';
import { plainText } from '../collection/plain-text.js';
import { labelled, labelText, printedText } from './case-labels.js';
import { COLS, LINES, ROWS, WIDTH } from './case-type.js';
import { GALLERY_OBJECTS } from './objects.js';
import { PLACED, VIEWS } from './placed.js';
import { galleryFittingsStep } from './room-fittings.js';
import { roomFinish } from './room-material.js';
import { ROOMS } from './room-plan.js';
import { wallCards } from './wall-cards.js';

it('puts each wall card beside its own work and sets the record for that work', () => {
  const source = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
  const hung = new Map(PLACED.map((p) => [p.id, p]));
  const cards = wallCards(), words = labelText().slice(labelled.length);
  const seen = new Set<number>(), wrong: number[] = [];
  for (const { matrix: { elements: m }, material, colour } of collectStep(galleryFittingsStep).pieces) {
    if (material !== roomFinish || colour?.[2] !== 0 || m[6] !== 0) continue;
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

it('labels both sloping boards in 303 with the five works behind each one', () => {
  // Seen from Gallery 304 facing east. Read each table from left to right.
  const order = [468588, 464116, 464115, 464117, 464113, 464084, 464120, 464121, 464114, 464119];
  const rows = printedText().slice(labelled.length);
  const labels = collectStep(galleryFittingsStep).pieces
    .filter((p) => p.material === roomFinish && p.colour?.[2] === 0 && p.matrix.elements[6] !== 0)
    .sort((a, b) => b.matrix.elements[12] - a.matrix.elements[12]);
  expect(labels).toHaveLength(order.length);
  for (const [i, { matrix, colour }] of labels.entries()) {
    const id = order[i], at = PLACED.find((p) => p.id === id), record = GALLERY_OBJECTS.find((e) => e.id === id);
    if (!colour || !at || !record) throw new Error('Missing work from the case in Gallery 303');
    const row = Math.fround(colour[1]) * 2 ** 24;
    expect(rows[row]).toEqual([record.title, record.date, record.medium, record.accession].map((s) => plainText(s).normalize()));
    const m = matrix.elements;
    expect(m[0]).toBeCloseTo(-0.22, 6);
    expect(Math.sign(m[12])).toBe(Math.sign(at.x));
    expect(Math.abs(m[12])).toBeGreaterThan(0.16);
    expect(Math.abs(m[12])).toBeLessThan(1.065);
    expect(Math.hypot(m[5], m[6])).toBeCloseTo(0.145, 6);
    expect(m[9]).toBeGreaterThan(0.65);
    expect(m[10]).toBeLessThan(-0.73);
    // Both edges sit 1–3 mm above the face of the board and inside its bounds.
    for (const end of [0, 1]) {
      const y = m[13] + end * m[5] - (at.floor - 0.16), z = m[14] + end * m[6] + 58.42;
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(0.15);
      const lift = (0.135 * y - 0.15 * z) / Math.hypot(0.135, 0.15);
      expect(lift).toBeGreaterThan(0.001);
      expect(lift).toBeLessThan(0.003);
    }
  }
});

it('prints the right gallery name and a displayed work on each entrance wall', () => {
  const rows = printedText(), seen = new Set<string>();
  const placed = new Set(PLACED.map((at) => at.id));
  const source = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
  expect(rows.slice(0, labelText().length)).toEqual(labelText());
  for (const { material, colour } of collectStep(galleryFittingsStep).pieces) {
    if (material !== roomFinish || !colour || colour[2] === 0) continue;
    const slot = Math.fround(colour[0]) * 2 ** 24;
    const number = ROOMS[slot - 1]?.[0];
    const view = VIEWS.find((v) => v.number === number);
    if (!number || !view) throw new Error('No view for room row ' + String(slot));
    const work = source.get(view.id);
    if (!work || work.gallery !== number || !placed.has(work.id)) throw new Error('No matching work in ' + number);
    const i = rows.length - 2 * slot;
    const title = plainText(view.title ?? '').normalize().replace(/\s+/gu, ' ').trim();
    const heading = 'Gallery ' + number;
    expect(rows[i]?.[0]).toBe(heading);
    expect(rows[i]?.slice(1).join(' ')).toBe(title === heading ? '' : title);
    expect(rows[i + 1]?.[1]).toBe(plainText(work.title || work.objectName).normalize());
    expect(rows[i + 1]?.[3]).toBe('Accession ' + work.accession);
    seen.add(number);
  }
  expect(seen.has('454')).toBe(true);
  expect(seen.size).toBeGreaterThan(150);
});

it('fits the labels, entrances and the shared alphabet into WebGL 2 textures', () => {
  const glyphs = new Set(['T…', 'B…']);
  for (const rows of printedText()) {
    for (const [i, line] of rows.entries()) for (const [glyph] of line.matchAll(/\P{M}\p{M}*/gu)) glyphs.add((i === 0 ? 'T' : 'B') + glyph);
  }
  expect(glyphs.size).toBeLessThan(COLS * ROWS);
  expect(Math.max(labelled.length, printedText().length - labelled.length, WIDTH * LINES)).toBeLessThanOrEqual(2048);
});
