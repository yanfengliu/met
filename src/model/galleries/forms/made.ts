/**
 * What the page's own thread knows of a work built by the makers: its size, the shape that stands for it from afar with the work's two colours and its
 * finish, and the record of its near form, which the detail layer has the form worker build (./near.ts). `npm run met-forms` writes the tables.
 */
import { BufferAttribute, BufferGeometry } from 'three';

import type { DetailForm, InstanceColour } from '../../../build/types.js';
import { SCULPTURE } from '../../collection/sculpture/form.js';
import type { Size } from '../../collection/types.js';
import { TONE, workColour } from './far-material.js';
import { FAR_SHAPES } from './far-shapes.js';
import { FAR_WORKS } from './far-works.js';

export interface Made {
  readonly size: Size;
  readonly form: BufferGeometry;
  readonly colour: InstanceColour;
  readonly detail: DetailForm;
}

const shapes = new Map<number, BufferGeometry>();

/** The `k`th far shape, in the unit box on its foot: two bytes for the number of corners, for each corner three of place, three of its normal and two of its tones, then two for each corner of a triangle. */
function shapeOf(k: number): BufferGeometry {
  const known = shapes.get(k);
  if (known) return known;
  const bytes = Uint8Array.from(atob(FAR_SHAPES[k] ?? ''), (c) => c.charCodeAt(0)), n = (bytes[0] ?? 0) * 256 + (bytes[1] ?? 0), position = new Float32Array(3 * n), normal = new Float32Array(3 * n), tone = new Uint8Array(2 * n);
  for (let i = 0; i < n; i += 1) {
    const at = 2 + 8 * i, turn = [0, 1, 2].map((q) => (bytes[at + 3 + q] ?? 0) - 128), long = Math.hypot(...turn) || 1;
    for (let q = 0; q < 3; q += 1) { position[3 * i + q] = (bytes[at + q] ?? 0) / 255 - (q === 1 ? 0 : 0.5); normal[3 * i + q] = (turn[q] ?? 0) / long; }
    tone[2 * i] = bytes[at + 6] ?? 0; tone[2 * i + 1] = bytes[at + 7] ?? 0;
  }
  const form = new BufferGeometry();
  form.name = `far-work-${String(k)}`;
  form.setAttribute('position', new BufferAttribute(position, 3));
  form.setAttribute('normal', new BufferAttribute(normal, 3));
  form.setAttribute(TONE, new BufferAttribute(tone, 2, true));
  const from = 2 + 8 * n;
  form.setIndex(new BufferAttribute(Uint16Array.from({ length: (bytes.length - from) / 2 }, (_, i) => (bytes[from + 2 * i] ?? 0) * 256 + (bytes[from + 2 * i + 1] ?? 0)), 1));
  shapes.set(k, form);
  return form;
}

let rows: Map<number, string> | undefined;
const made = new Map<number, Made>();

function table(): ReadonlyMap<number, string> {
  return rows ??= new Map(FAR_WORKS.split(/[;\n]+/).filter((r) => r !== '').map((r) => [Number(r.slice(0, r.indexOf(' '))), r]));
}

/** Whether the work already has a form, without making that form just to rule it out as a painting. */
export const hasMaker = (id: number): boolean => table().has(id);

/** The work `id` as the makers build it, or undefined where the galleries give it a form of their own. */
export function madeOf(id: number): Made | undefined {
  const known = made.get(id), row = table().get(id);
  if (known || row === undefined) return known;
  const fields = row.split(' ');
  const [, shape = 0, w = 1, h = 1, d = 1, , second = 0, rough = 60, metal = 0, triangles = 1, reach = 4] = fields.map(Number), size: Size = { w, h, d };
  const work: Made = { size, form: shapeOf(shape), colour: workColour('#' + (fields[5] ?? '888888'), rough, metal, second), detail: { record: { kind: SCULPTURE, id, w, h, d, work: 1 }, triangles, reach } };
  made.set(id, work);
  return work;
}
