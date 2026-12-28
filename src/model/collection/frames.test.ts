/** Verify the four rails as drawn, including works on paper promoted from block records, and the frames in one piece that follow a shaped canvas
 * (./shaped-canvas.ts): one a work, of its own outline, with the code after the four sides'.
 * The material can still look wrong with correct instance bytes. Inspect close and oblique views too.
 */
import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { Timeline } from '../../build/timeline.js';
import { deck } from '../galleries/deck.js';
import { boxed } from '../galleries/pedestal.js';
import { SHROUD } from '../egypt/shroud.js';
import { displayOf } from '../galleries/display.js';
import { GALLERY_OBJECTS } from '../galleries/objects.js';
import { PLACED } from '../galleries/placed.js';
import { galleryObjectSteps } from '../galleries/steps.js';
import { isSheet } from '../lib/index.js';
import { MOULDINGS } from './frames-relief.js';
import { frameRelief, gilt, mouldingOf, railColour, shapedColour } from './frames.js';
import { unitBox } from './kinds.js';
import { collectionStep, entryOf } from './place.js';
import { shapedFrame } from './shaped-canvas.js';
import { SPACES_A } from './spaces-a.js';
import { SPACES_B } from './spaces-b.js';
import type { PlaceholderEntry } from './types.js';

const spaces = [...SPACES_A, ...SPACES_B];
const objects = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
function record(id: number): PlaceholderEntry {
  return objects.get(id) ?? entryOf(id);
}

describe('the mounts of the works on the walls', () => {
  it('distinguishes supports in the catalogue, including a work in the hand-picked collection', () => {
    // The Aristotle (437394) hangs among ebony frames in a gilt one (interior-images.md #143).
    const examples = [436535, 437998, 437788, 437881, 437394, 306173, 49132, 445297, 490586];
    expect(examples.map((id) => mouldingOf(record(id)))).toEqual(['palmette', 'bead', 'cove', 'ripple', 'palmette', 'paper', 'scroll', 'cloth', 'plain']);
  });

  it('binds one correctly oriented set of four mouldings, or one shaped frame, to each actual framed work', () => {
    const expected = new Map<number, PlaceholderEntry>();
    // The Lehman Wing's rooms build their pictures' frames themselves (../roche-south/lehman-frames.ts).
    const framed = new Set(spaces.filter((d) => d.framed).flatMap((d) => d.placements.map((p) => p.id)));
    for (const at of [...PLACED, ...spaces.flatMap((d) => d.placements)]) {
      const display = objects.has(at.id) ? displayOf(record(at.id)) : undefined;
      if (display?.bare || framed.has(at.id)) continue;
      const entry = display?.entry ?? record(at.id);
      if (entry.kind === 'frame' && (entry.display === 'wall' || entry.id === SHROUD)) expected.set(entry.id, entry);
    }
    expect(expected.size).toBeGreaterThan(1200);
    expect(expected.get(SHROUD)?.display).toBe('plinth');
    const model = new Timeline([...spaces.map(collectionStep), ...galleryObjectSteps]);
    const base = [];
    for (const step of model.steps) for (const mesh of step.meshes) {
      if (!mesh.instanceColor || (mesh.material !== boxed && mesh.material !== deck)) continue;
      for (let i = 0; i < mesh.count; i++) {
        if (Number(model.tagOf(mesh, i)?.id) === SHROUD) base.push(new Vector3().fromBufferAttribute(mesh.instanceColor, i).toArray());
      }
    }
    expect(base).toEqual([[Math.fround(.4065 / 1.013), Math.fround(.016 / .45), 0]]);
    const rails = new Map<number, Matrix4[]>();
    const shaped = new Set<number>();
    const sides = ['top', 'bottom', 'left', 'right'] as const;
    for (const step of model.steps) {
      const meshes = step.meshes.filter((m) => m.material === gilt && !isSheet(m.geometry));
      expect(meshes.filter((m) => m.geometry === unitBox()).length).toBeLessThanOrEqual(1);
      expect(new Set(meshes.map((m) => m.geometry)).size).toBe(meshes.length);
      for (const mesh of meshes) {
        if (!mesh.instanceColor) throw new Error('The frame material needs its instance colours.');
        for (let i = 0; i < mesh.count; ++i) {
          const id = Number(model.tagOf(mesh, i)?.id);
          const entry = expected.get(id);
          if (!entry) throw new Error(`Unexpected frame ${String(id)}`);
          const colour = new Vector3().fromBufferAttribute(mesh.instanceColor, i).toArray();
          const slot = Math.round(colour[1] * 4);
          if (slot === sides.length) {
            expect(colour).toEqual(shapedColour(entry).map(Math.fround));
            expect(mesh.geometry, String(id)).toBe(shapedFrame(id)?.geometry);
            if (shaped.has(id)) throw new Error(`Object ${String(id)} has two shaped frames.`);
            shaped.add(id);
            continue;
          }
          const side = sides[slot];
          if (side === undefined) throw new Error('Invalid frame side.');
          expect(colour).toEqual(railColour(entry, side).map(Math.fround));
          const set = rails.get(id) ?? [];
          if (set[slot]) throw new Error(`Frame ${String(id)} has two ${side} rails.`);
          set[slot] = new Matrix4();
          mesh.getMatrixAt(i, set[slot]);
          rails.set(id, set);
        }
      }
    }
    expect([...shaped].sort()).toEqual([437788, 437794, 437795]);
    expect([...rails.keys(), ...shaped].sort()).toEqual([...expected.keys()].sort());
    for (const [top, bottom, left, right] of rails.values()) {
      if (!top || !bottom || !left || !right) throw new Error('Rail missing.');
      expect(top.elements[13]).toBeGreaterThan(bottom.elements[13]);
      const across = new Vector3().setFromMatrixPosition(right).sub(new Vector3().setFromMatrixPosition(left));
      expect(across.dot(new Vector3().setFromMatrixColumn(top, 0))).toBeGreaterThan(0);
      // The uprights cover the ends omitted from the horizontal rails. Check the seams on the actual float32 instances.
      const joint = (m: Matrix4, x: number, y: number): Vector3 => new Vector3(x, y, .5).applyMatrix4(m);
      const gaps = [
        joint(top, -.5, 1).distanceTo(joint(left, .5, 1)),
        joint(top, .5, 1).distanceTo(joint(right, -.5, 1)),
        joint(bottom, -.5, 0).distanceTo(joint(left, .5, 0)),
        joint(bottom, .5, 0).distanceTo(joint(right, -.5, 0)),
        Math.abs(new Vector3().setFromMatrixColumn(left, 0).length() - top.elements[5]),
        Math.abs(new Vector3().setFromMatrixColumn(right, 0).length() - bottom.elements[5]),
      ];
      expect(Math.max(...gaps)).toBeLessThan(2e-5);
    }
  });

  it('keeps separate mip chains with nonflat normals and a recessed field on every moulding', () => {
    const tile = frameRelief();
    const { width, height, depth, data } = tile.image;
    expect(tile.generateMipmaps).toBe(true);
    expect(width).toBe(2 * height);
    expect(depth).toBe(MOULDINGS.length);
    if (!data) throw new Error('Frame relief missing.');
    const stride = 4 * width * height;
    for (let layer = 0; layer < depth; layer++) {
      let dark = 255, light = 0, left = 255, right = 0;
      for (let i = stride * layer; i < stride * (layer + 1); i += 4) {
        const slope = data[i + 1] ?? NaN, tone = data[i + 2] ?? NaN;
        dark = Math.min(dark, tone);
        light = Math.max(light, tone);
        left = Math.min(left, slope);
        right = Math.max(right, slope);
      }
      expect(right - left).toBeGreaterThan(50);
      expect(light - dark).toBeGreaterThan(10);
    }
  });
});
