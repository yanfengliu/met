/** Choose a walkable viewing position in each populated room. Prefer the highest-ranked work that can
 * be viewed frontally from a little way back. Reject shots occluded by the building or the other displays. */
import { Box3, Layers, Ray, Vector3 } from 'three';

import type { Timeline } from '../src/build/timeline.js';
import { displayOf, piecesOf } from '../src/model/galleries/display.js';
import type { GalleryPlacement } from '../src/model/galleries/display.js';
import type { Gallery } from '../src/model/galleries/index.js';
import { inside } from '../src/model/galleries/site.js';
import type { Site } from '../src/model/galleries/site.js';
import type { PlaceholderEntry } from '../src/model/collection/types.js';
import { ModelPicker } from '../src/viewer/pick.js';
import { GeometryBvhs } from '../src/walk/bvh-cache.js';
import { BODY } from '../src/walk/walker.js';
import { sampledWallWork } from '../src/model/galleries/wall-work.js';
import type { GalleryView } from '../src/model/galleries/display.js';

export function pickerFor(t: Timeline): ModelPicker {
  const meshes = t.steps.flatMap((s) => s.meshes);
  for (const mesh of meshes) mesh.computeBoundingSphere();
  return new ModelPicker(meshes, new GeometryBvhs(), -10, { enabled: false, height: 0 }, new Layers(), (m, i) => t.tagOf(m, i));
}

export function galleryView(
  gallery: Gallery,
  entries: readonly PlaceholderEntry[],
  placements: readonly GalleryPlacement[],
  built: Site,
  picker: ModelPicker,
): GalleryView {
  const room = built.room(gallery);
  const poses = [];
  for (const [rank, entry] of entries.entries()) {
    const at = placements.find((p) => p.id === entry.id);
    if (!at) continue;
    const display = displayOf(entry);
    const object = piecesOf(display, at)[0];
    if (!object) continue;
    const target = new Vector3(0, 0.5, 0).applyMatrix4(object.matrix);
    const wall = display.entry.display === 'wall';
    const size = Math.max(display.entry.size.w, display.entry.size.h);
    const distance = Math.min(4.5, Math.max(wall ? 1.95 : 1.65, size * 1.55));
    const priority = (entry.grid || sampledWallWork(entry) ? 3 : display.form ? 1.9 : entry.kind === 'plinth' ? -3 : 0) + Math.min(size, 2) * 0.4 - rank * 0.35;
    for (const yaw of [0, 0.38, -0.38, 0.8, -0.8, 1.2, -1.2, ...(wall ? [] : [Math.PI / 2, -Math.PI / 2, Math.PI])]) {
      for (const scale of [1, 0.8, 1.2, 0.55, 0.38]) {
        const d = distance * scale;
        const eye = new Vector3(target.x + Math.sin(at.facing + yaw) * d, at.floor + BODY.eye, target.z + Math.cos(at.facing + yaw) * d);
        if (!inside(gallery, eye.x, eye.z)) continue;
        const value = priority - 1.4 * Math.abs(yaw) - 3 * Math.abs(scale - 1);
        poses.push({ value, eye, target, id: entry.id, y: at.floor });
      }
    }
  }
  const body = new Box3();
  for (const { eye, target, id, y } of poses.sort((a, b) => b.value - a.value)) {
    const r = BODY.radius + 0.04;
    body.min.set(eye.x - r, y + 0.006, eye.z - r);
    body.max.set(eye.x + r, y + BODY.height + 0.02, eye.z + r);
    if (!room.supported(body, y) || room.intersects(body)) continue;
    const hit = picker.hit(new Ray(eye, target.clone().sub(eye).normalize()), { throughTransparent: true, far: 6 });
    if (hit?.tag?.kind === 'artwork' && hit.tag.id === String(id)) return { number: gallery.number, title: gallery.title, id, eye: eye.toArray(), target: target.toArray() };
  }
  throw new Error(`No clear view of the works in gallery ${gallery.number}`);
}
