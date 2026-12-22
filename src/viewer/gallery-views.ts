/** The gallery picker and view=gallery-… use the same tested sightlines. F puts the walker at this eye. */
import { CUBICULUM_VIEW } from '../model/galleries/cubiculum.js';
import type { GalleryView } from '../model/galleries/display.js';
import { GALLERY_OBJECTS } from '../model/galleries/objects.js';
import { GALLERY_VIEWS } from '../model/galleries/placements.js';
import type { Spawn } from '../walk/spawns.js';
import { BODY } from '../walk/walker.js';

const byId = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
// The two sculpture rooms are hung by the collection steps. They have no
// placements in the numbered-room data, so the automatic picker missed them.
const sculpture: readonly GalleryView[] = [
  { number: '153', title: 'Greek Art · Wounded Amazon', id: 253373, eye: [-86.48, 5.71, -17.79], target: [-85.99, 5.909, -14.45] },
  { number: '700', title: 'Charles Engelhard Court · Ruth Gleaning', id: 11952, eye: [86.23, 5.11, -118.69], target: [88.15, 4.786, -118.31] },
];
export const visits: readonly GalleryView[] = [...GALLERY_VIEWS, CUBICULUM_VIEW, ...sculpture].sort((a, b) => a.number.localeCompare(b.number, 'en'));
export const galleryById = new Map(visits.map((v) => ['gallery-' + v.number, v]));
export const galleryOptions = [...galleryById].map(([id, v]) => ({
  id, label: v.number + ' · ' + (v.title || byId.get(v.id)?.department || 'Gallery'),
}));

export function gallerySpawn(id: string | null): Spawn | null {
  const visit = galleryById.get(id ?? '');
  if (!visit) return null;
  const [x, y, z] = visit.eye;
  const [tx, ty, tz] = visit.target;
  return {
    id: 'gallery-' + visit.number, label: 'Gallery ' + visit.number,
    feet: [x, y - BODY.eye, z], facing: [tx - x, tz - z],
    pitch: Math.atan2(ty - y, Math.hypot(tx - x, tz - z)) * 180 / Math.PI,
  };
}
