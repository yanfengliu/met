/** Choose a walkable viewing position in each populated room. A room with walls of its own (src/model/galleries/room-shell.ts) is seen across its floor from a
 * doorway, a corner or a side, with a work on the crosshair. In the others prefer the highest-ranked work that can
 * be viewed frontally from a little way back. Reject shots occluded by the building or the other displays. */
import { Box3, Layers, Ray, Vector3 } from 'three';

import type { Timeline } from '../src/build/timeline.js';
import { displayOf, piecesOf } from '../src/model/galleries/display.js';
import type { GalleryPlacement } from '../src/model/galleries/display.js';
import type { Gallery } from '../src/model/galleries/index.js';
import { floorsOf } from '../src/model/galleries/room-hang.js';
import { doorsOf } from '../src/model/galleries/room-openings.js';
import { BUILT } from '../src/model/galleries/room-table.js';
import { SARDIS } from '../src/model/galleries/sardis-plan.js';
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

/** How far the crosshair's work may be: the card shows within 6 m (src/walk/look.ts). */
const REACH = { least: 2.4, most: 5.8 } as const;
/** The rays that judge a picture: across half its width at 16:9 and half its height, in tangents of the angle. */
const RAYS = { across: [-0.68, -0.51, -0.34, -0.17, 0, 0.17, 0.34, 0.51, 0.68], up: [-0.3, -0.15, 0, 0.15, 0.3] } as const;

/** Across the room: deep, with many works in it and nothing close before the eye; undefined where no such place is free. */
function roomView(gallery: Gallery, entries: readonly PlaceholderEntry[], placements: readonly GalleryPlacement[], room: ReturnType<Site['room']>, picker: ModelPicker): GalleryView | undefined {
  const plan = BUILT.get(gallery.number);
  const first = placements[0];
  const floor = plan && floorsOf(plan)[0];
  if (!plan || !first || !floor) return undefined;
  const y = first.floor;
  const [x0, z0, x1, z1] = floor;
  const middle = new Vector3((x0 + x1) / 2, y + 1.3, (z0 + z1) / 2);
  const inset = Math.min(1, Math.min(x1 - x0, z1 - z0) / 5);
  const spots: { readonly x: number; readonly z: number; readonly bonus: number }[] = doorsOf(gallery.number).flatMap((d) => [0.45, 0.9].map((off) => {
    const [a, u] = [d.at + d.side * off, (d.from + d.to) / 2];
    return d.axis === 'x' ? { x: a, z: u, bonus: 0.5 } : { x: u, z: a, bonus: 0.5 };
  }));
  for (const x of [x0 + inset, middle.x, x1 - inset]) for (const z of [z0 + inset, middle.z, z1 - inset]) if (x !== middle.x || z !== middle.z) spots.push({ x, z, bonus: x === middle.x || z === middle.z ? 0 : 0.35 });
  const works = placements.flatMap((at) => {
    const entry = entries.find((e) => e.id === at.id);
    const object = entry && piecesOf(displayOf(entry), at)[0];
    return entry && object ? [{ id: at.id, facing: at.facing, entry, point: new Vector3(0, 0.5, 0).applyMatrix4(object.matrix) }] : [];
  });
  const sees = (eye: Vector3, point: Vector3, id: number, far: number): boolean => {
    const hit = picker.hit(new Ray(eye, point.clone().sub(eye).normalize()), { throughTransparent: true, far });
    return hit?.tag?.kind === 'artwork' && hit.tag.id === String(id);
  };
  const body = new Box3();
  const r = BODY.radius + 0.04;
  const poses = spots.flatMap(({ x, z, bonus }) => {
    const eye = new Vector3(x, y + BODY.eye, z);
    body.min.set(x - r, y + 0.006, z - r);
    body.max.set(x + r, y + BODY.height + 0.02, z + r);
    if (!inside(gallery, x, z) || !room.supported(body, y) || room.intersects(body)) return [];
    const toMiddle = middle.clone().sub(eye).setY(0).normalize();
    return works.flatMap(({ id, facing, entry, point }) => {
      const way = point.clone().sub(eye);
      const distance = way.length();
      if (distance < REACH.least || distance > REACH.most) return [];
      const [flat, pitch] = [way.clone().setY(0).normalize(), Math.abs(way.y) / distance];
      if (pitch > 0.24) return [];
      // The crosshair alone cannot tell a relief from its blank back. Keep at least a third of the front in projection.
      if (-flat.x * Math.sin(facing) - flat.z * Math.cos(facing) < 1 / 3) return [];
      const shown = entry.grid !== undefined || sampledWallWork(entry) ? 0.5 : displayOf(entry).form ? 0.3 : 0;
      return [{ eye, point, id, flat, value: bonus + shown + 1.6 * flat.dot(toMiddle) - 3 * pitch + 0.1 * distance }];
    });
  });
  let best: { readonly value: number; readonly view: GalleryView } | undefined;
  for (const { eye, point, id, flat, value } of poses.sort((a, b) => b.value - a.value).slice(0, 26)) {
    if (!sees(eye, point, id, 6)) continue;
    const ahead = point.clone().sub(eye).normalize();
    const right = new Vector3(-flat.z, 0, flat.x);
    const up = right.clone().cross(ahead);
    let [deep, near, n] = [0, 0, 0];
    for (const a of RAYS.across) for (const b of RAYS.up) {
      const hit = picker.hit(new Ray(eye, ahead.clone().addScaledVector(right, a).addScaledVector(up, b).normalize()), { throughTransparent: true, far: 40 });
      const far = hit?.distance ?? 12;
      deep += Math.min(12, far);
      if (far < 1.7) near += 1;
      n += 1;
    }
    const seen = works.filter((w) => {
      const to = w.point.clone().sub(eye);
      const depth = to.dot(ahead);
      return depth > 1 && Math.abs(to.dot(right)) < 0.7 * depth && Math.abs(to.dot(up)) < 0.36 * depth && sees(eye, w.point, w.id, 40);
    }).length;
    const score = value + 0.32 * (deep / n) + 0.3 * Math.min(9, seen) - 7 * (near / n);
    if (best === undefined || score > best.value) best = { value: score, view: { number: gallery.number, title: gallery.title, id, eye: eye.toArray(), target: point.toArray() } };
  }
  return best?.view;
}

export function galleryView(
  gallery: Gallery,
  entries: readonly PlaceholderEntry[],
  placements: readonly GalleryPlacement[],
  built: Site,
  picker: ModelPicker,
): GalleryView {
  const room = built.room(gallery);
  // The Annenberg visit opens close to Van Gogh's Wheat Field with Cypresses. Keep the eye and frame
  // together when rehanging it. Use the same support, reach and corner sightlines as other close views.
  // In 160 keep the face and carved roll of the short column in sight together.
  const focus = gallery.number === '822' ? 436535 : gallery.number === '160' ? SARDIS : undefined;
  const across = focus === undefined ? roomView(gallery, entries, placements, room, picker) : undefined;
  if (across) return across;
  const poses = [];
  for (const [rank, entry] of entries.entries()) {
    if (focus !== undefined && entry.id !== focus) continue;
    const at = placements.find((p) => p.id === entry.id);
    if (!at) continue;
    const display = displayOf(entry);
    const object = piecesOf(display, at)[0];
    if (!object) continue;
    const target = new Vector3(0, 0.5, 0).applyMatrix4(object.matrix);
    const wall = display.entry.display === 'wall';
    const size = Math.max(display.entry.size.w, display.entry.size.h);
    // From the aisle the capital meets the top edge. Stand to one side and
    // aim 7 cm below centre to include the projecting foot at 55 degrees.
    if (entry.id === SARDIS) {
      const eye = new Vector3(-89.7, at.floor + BODY.eye, -19.96);
      if (inside(gallery, eye.x, eye.z)) poses.push({ value: 8, eye, target: target.clone().setY(target.y - 0.07), id: entry.id, y: at.floor, corners: [] });
    }
    // A small folio needs a closer look. For deep reliefs measure from the front, not the middle of the stone.
    const distance = Math.min(4.5, Math.max(wall ? 0.81 : 1.65, size * 1.55));
    const depth = wall && display.entry.size.d > 0.15 ? display.entry.size.d / 2 : 0;
    const corners = wall ? [-0.38, 0.38].flatMap((x) => [0.12, 0.88].map((y) => new Vector3(x, y, 0.5).applyMatrix4(object.matrix))) : [];
    const priority = (entry.grid || sampledWallWork(entry) ? 3 : display.form ? 1.9 : entry.kind === 'plinth' ? -3 : 0) + Math.min(size, 2) * 0.4 - rank * 0.35;
    for (const yaw of [0, 0.38, -0.38, 0.8, -0.8, 1.2, -1.2, ...(wall ? [] : [Math.PI / 2, -Math.PI / 2, Math.PI])]) {
      for (const scale of [1, 0.8, 1.2, 0.55, 0.38]) {
        const d = distance * scale + depth;
        const eye = new Vector3(target.x + Math.sin(at.facing + yaw) * d, at.floor + BODY.eye, target.z + Math.cos(at.facing + yaw) * d);
        if (!inside(gallery, eye.x, eye.z)) continue;
        const value = priority - 1.4 * Math.abs(yaw) - 3 * Math.abs(scale - 1);
        poses.push({ value, eye, target, id: entry.id, y: at.floor, corners });
      }
    }
  }
  const body = new Box3();
  let fallback: GalleryView | undefined;
  for (const { eye, target, id, y, corners } of poses.sort((a, b) => b.value - a.value)) {
    const r = BODY.radius + 0.04;
    body.min.set(eye.x - r, y + 0.006, eye.z - r);
    body.max.set(eye.x + r, y + BODY.height + 0.02, eye.z + r);
    if (!room.supported(body, y) || room.intersects(body)) continue;
    const visible = (point: Vector3): boolean => {
      const hit = picker.hit(new Ray(eye, point.clone().sub(eye).normalize()), { throughTransparent: true, far: 6 });
      return hit?.tag?.kind === 'artwork' && hit.tag.id === String(id);
    };
    if (!visible(target)) continue;
    const view = { number: gallery.number, title: gallery.title, id, eye: eye.toArray(), target: target.toArray() };
    // Keep the best centre sightline in a cramped room, prefer a view unobstructed at all four corners.
    if (corners.every(visible)) return view;
    fallback ??= view;
  }
  if (fallback) return fallback;
  throw new Error(`No clear view of the works in gallery ${gallery.number}`);
}
