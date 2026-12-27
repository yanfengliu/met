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
import { FACE } from './room-shapes.js';
import { galleryRoomsStep } from './room-shell.js';
import { BUILT, MARK } from './room-table.js';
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
        || ![.3, .23, .17].some((distance) => Math.abs(dx * cos - dz * sin - half - distance) < .0001) || Math.abs(dx * sin + dz * cos - .006) > .0001
        || Math.abs(m[13] + m[5] / 2 - at.floor - 1.36) > .0001 || Math.abs(m[8] - sin) > .0001 || Math.abs(m[10] - cos) > .0001) wrong.push(entry.id);
    seen.add(entry.id);
  }
  expect(wrong).toEqual([]);
  expect(seen.size).toBeGreaterThan(900);
  expect(seen.size).toBe(words.length);
  expect(words[cards.findIndex(({ entry }) => entry.id === 436535)]).toEqual(['Vincent van Gogh', 'Wheat Field with Cypresses', '1889   Oil on canvas', '1993.132']);
});

it('keeps the whole card on the wall, on this side of every corner and clear of other frames and door trim', () => {
  const walls = collectStep(galleryRoomsStep).pieces.filter((p) => p.geometry === FACE).map(({ matrix, colour }) => {
    const m = matrix.elements, x = m[8] !== 0;
    const u = x ? m[14] : m[12], w = Math.hypot(m[0], m[2]) / 2;
    const bits = Math.round((colour?.[0] ?? 0) * 2 ** 24);
    const marks = Math.floor(bits / 512 ** 2);
    const name = ROOMS[bits % 512 ** 2 - 1]?.[0];
    const trim = name && BUILT.get(name)?.finish.casing;
    const casing = trim === 'stone' ? 0.21 : trim === 'moulded' ? 0.18 : 0;
    // The face maker packs its jamb flags from the reader's left, which need not be the low world coordinate.
    const reversed = m[0] + m[2] < 0;
    const a = marks & (reversed ? MARK.end : MARK.start) ? casing : 0;
    const b = marks & (reversed ? MARK.start : MARK.end) ? casing : 0;
    return { x, at: x ? m[12] : m[14], side: x ? m[8] : m[10], lo: u - w, hi: u + w, a, b, y: m[13], top: m[13] + m[5] };
  });
  const cards = wallCards(), wrong: number[] = [];
  const hang = cards.map(({ entry, at }) => {
    const x = Math.abs(Math.sin(at.facing)) > 0.5;
    const half = entry.size.w / 2 + (entry.kind === 'frame' ? frameBorder(entry) : 0);
    return { x, plane: x ? at.x : at.z, along: x ? at.z : at.x, floor: at.floor, half };
  });
  for (const { matrix, material, colour } of collectStep(galleryFittingsStep).pieces) {
    const m = matrix.elements;
    if (material !== roomFinish || colour?.[2] !== 0 || m[6] !== 0) continue;
    const index = Math.round(colour[1] * 2 ** 24);
    const entry = cards[index]?.entry, work = hang[index];
    if (!entry || !work) throw new Error('No work beside this card');
    const { x, along } = work;
    const u = x ? m[14] : m[12], side = x ? m[8] : m[10], at = x ? m[12] : m[14];
    const lo = u - 0.11, hi = u + 0.11;
    // The west stair has its own wall (../core/vaux-stairs.ts). Allow 10 microns for float32 coordinates.
    const stair = entry.gallery === '521' && !x && side < 0 && Math.abs(at + 127.206) < 1e-5 && lo > -11.25 && hi < 11.25;
    let support = 0;
    let cut = false;
    for (const wall of walls) {
      if (wall.y >= m[13] + m[5] || wall.top <= m[13]) continue;
      if (wall.x !== x) {
        if (wall.lo < at && wall.hi > at && Math.min(lo, along) < wall.at && Math.max(hi, along) > wall.at) cut = true;
      } else if (side === wall.side && Math.abs((at - wall.at) * side - 0.006) < 1e-5
        && wall.y < m[13] && wall.top > m[13] + m[5]) {
        // The disjoint faces (room-joints.test.ts) may meet under the card.
        support += Math.max(0, Math.min(hi, wall.hi - wall.b) - Math.max(lo, wall.lo + wall.a));
      }
    }
    if (hang.some((h) => h.x === x && Math.abs(h.plane - at) < 0.03 && Math.abs(h.floor - work.floor) < 0.2
      && lo < h.along + h.half && hi > h.along - h.half)) cut = true;
    if ((!stair && support < 0.22 - 1e-5) || cut) wrong.push(entry.id);
  }
  expect(wrong).toEqual([]);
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
  const walls = collectStep(galleryRoomsStep).pieces.filter((p) => p.geometry === FACE).map((p) => p.matrix.elements);
  const placed = new Set(PLACED.map((at) => at.id));
  const source = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
  expect(rows.slice(0, labelText().length)).toEqual(labelText());
  for (const { material, colour, matrix } of collectStep(galleryFittingsStep).pieces) {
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
    // The whole text must be 4 mm in front of the finish. Measuring from the masonry buried the text by 8 mm.
    const m = matrix.elements;
    if (number === '521') {
      // The west stair's own plaster at X = 13.57 (../core/vaux-stairs.ts).
      expect(m[12]).toBeCloseTo(13.57 - 0.004, 6);
    } else {
      const supported = walls.some((w) => {
        if (m[8] !== w[8] || m[10] !== w[10] || m[13] < w[13] || m[13] + m[5] > w[13] + w[5]) return false;
        const x = m[12] - w[12], z = m[14] - w[14];
        return Math.abs(x * m[8] + z * m[10] - 0.004) < 1e-6
          && 2 * Math.abs(x * m[10] - z * m[8]) + Math.hypot(m[0], m[2]) <= Math.hypot(w[0], w[2]);
      });
      expect.soft(supported, heading).toBe(true);
    }
    // Returns used to cut into the lettering in 218, 342 and 805.
    const cut = walls.some((w) => {
      if (m[8] * w[8] + m[10] * w[10] !== 0 || m[13] >= w[13] + w[5] || m[13] + m[5] <= w[13]) return false;
      const x = m[12] - w[12], z = m[14] - w[14];
      return 2 * Math.abs(x * m[8] + z * m[10]) < Math.hypot(w[0], w[2])
        && 2 * Math.abs(x * w[8] + z * w[10]) < Math.hypot(m[0], m[2]);
    });
    expect.soft(cut, heading).toBe(false);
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
