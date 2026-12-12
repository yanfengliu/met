/** The gallery picker and view=gallery-… use the same tested sightlines. F puts the walker at this eye. */
import { CUBICULUM_VIEW } from '../model/galleries/cubiculum.js';
import type { GalleryView } from '../model/galleries/display.js';
import { GALLERY_OBJECTS } from '../model/galleries/objects.js';
import { GALLERY_VIEWS } from '../model/galleries/placements.js';
import type { Spawn } from '../walk/spawns.js';
import { BODY } from '../walk/walker.js';

const byId = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
export const visits: readonly GalleryView[] = [...GALLERY_VIEWS, CUBICULUM_VIEW].sort((a, b) => a.number.localeCompare(b.number, 'en'));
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
