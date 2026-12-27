/** A small foot casts its own contact shadow. Check the actual instanced supports across the building. */
import { Matrix4, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { Timeline } from '../../build/timeline.js';
import { vitrineGlass } from '../collection/material.js';
import { MUSICIAN } from './berlin-profile.js';
import { caseLines, labelled } from './case-labels.js';
import { deck } from './deck.js';
import { COLUMNS, CONTACT, PITCH, RECORD, shadows } from './footprint.js';
import { CASE_PRINTS } from './forms/case-prints.js';
import { madeOf } from './forms/made.js';
import { boxed } from './pedestal.js';
import { galleryObjectSteps } from './steps.js';

it('prints the words on the case, including those in italics, without printing the tags', () => {
  const helmets = labelled.filter((work) => work.title.includes('<i>Spangenhelm</i>'));
  expect(helmets.length).toBeGreaterThan(0);
  for (const helmet of helmets) expect(caseLines(helmet)[0]).toBe('Helmet (Spangenhelm)');
  expect(labelled.flatMap(caseLines).filter((line) => /<\/?[a-z][^<>]*>/i.test(line))).toEqual([]);
});

it('matches every glazed gallery deck to its own hood and fits the shadow to the foot of the amphora', () => {
  const timeline = new Timeline(galleryObjectSteps);
  const hoods = new Set<string>(), glazed = new Set<string>();
  let foot = 0;
  const tint = new Vector3();
  const m = new Matrix4();
  for (const step of timeline.steps) {
    for (const mesh of step.meshes) {
      if (mesh.material !== deck && mesh.material !== boxed && mesh.material !== vitrineGlass) continue;
      for (let i = 0; i < mesh.count; i++) {
        const id = timeline.tagOf(mesh, i)?.id;
        if (!id) throw new Error('Untagged support');
        if (mesh.material === vitrineGlass) {
          hoods.add(id);
          continue;
        }
        if (!mesh.instanceColor) throw new Error('Missing object footprint');
        tint.fromBufferAttribute(mesh.instanceColor, i);
        if (tint.z > 0) {
          const label = labelled[tint.z * 8192 - 1];
          if (!label || String(label.id) !== id) throw new Error('Wrong printed label ' + id);
          glazed.add(id);
          if (id === '544077') expect(caseLines(label)).toEqual(['Lion Cub', 'ca. 3100–2900 BCE', 'Quartzite', '66.99.2']);
        }
        if (id === String(MUSICIAN)) {
          mesh.getMatrixAt(i, m);
          foot = tint.x * new Vector3().setFromMatrixScale(m).x * 2;
        }
      }
    }
  }
  expect(hoods.size).toBeGreaterThan(1400);
  expect(glazed).toEqual(hoods);
  // The foot is about 42% of the full 25.7 cm diameter in DP-16774-001.
  expect(foot).toBeGreaterThan(.09);
  expect(foot).toBeLessThan(.13);
  expect(vitrineGlass.depthWrite).toBe(false);
  expect(vitrineGlass.transparent).toBe(true);
  expect(vitrineGlass.userData['castShadow']).toBe(false);
});

it('shades the paws, both arms of the tongs and the foot of the sauceboat, leaving their gaps light', () => {
  const { data, width } = shadows(CASE_PRINTS, labelled).image;
  if (!data) throw new Error('Missing deck shadows');
  // Sample the ink before the broad falloff. Positions are millimetres from the middle of the case.
  const mark = (id: number, x: number, z: number): number => {
    const n = labelled.findIndex((e) => e.id === id);
    if (n < 0) throw new Error('Missing case ' + String(id));
    const base = PITCH * (n % COLUMNS + width * Math.floor(n / COLUMNS));
    const span = (i: number): number => ((data[base + i] ?? 0) + 256 * (data[base + i + 1] ?? 0)) / 10;
    if (!span(0)) return 0;
    const cell = (mm: number, axis: number): number => Math.floor(PITCH / 2 + CONTACT * mm / span(axis));
    return (data[base + cell(x, 0) + width * cell(z, 2)] ?? 0) / 255;
  };
  for (const [x, z] of [[-76, -39], [-85, 8], [70, -16], [49, 39]] as const) expect(mark(701639, x, z)).toBeGreaterThan(.5);
  expect(mark(701639, 0, 0)).toBeLessThan(.2);
  for (const z of [-17, 17]) expect(mark(8022, 6, z)).toBeGreaterThan(.3);
  expect(mark(8022, 0, 0)).toBeLessThan(.1);
  expect(mark(7212, -20, 0)).toBeGreaterThan(.65);
  expect(mark(7212, 86, 0)).toBeLessThan(.1);
  expect(mark(MUSICIAN, 0, 0)).toBe(0);
});

it('keeps the footprint of each maker’s work at the matching label, with empty borders for filtering', () => {
  const ordered = [...labelled].reverse();
  const { data, width, height } = shadows(CASE_PRINTS, ordered).image;
  if (!data) throw new Error('Missing case atlas');
  expect(Math.max(width, height)).toBeLessThanOrEqual(2048);
  const bad: number[] = [];
  let records = 0;
  ordered.forEach(({ id }, i) => {
    const size = madeOf(id)?.size;
    const base = PITCH * (i % COLUMNS + width * Math.floor(i / COLUMNS));
    const word = (j: number): number => (data[base + j] ?? 0) + 256 * (data[base + j + 1] ?? 0);
    if (word(0) !== Math.round(10000 * (size?.w ?? 0)) || word(2) !== Math.round(10000 * (size?.d ?? 0))) bad.push(id);
    if (size) records++;
    // The shader clamps at the centres of the second and penultimate rows and columns.
    for (const edge of [1, PITCH - 2]) for (let k = 1; k < PITCH - 1; k++) {
      if (data[base + width * k + edge] !== 0 || data[base + width * edge + k] !== 0) bad.push(id);
    }
  });
  expect(bad).toEqual([]);
  expect(atob(CASE_PRINTS).length).toBe(records * RECORD);
});
