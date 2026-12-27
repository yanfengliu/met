/**
 * Generate the galleries' hang from the model as built, offline. See docs/research/galleries.md.
 * Rooms hung by hand keep the positions the committed file gives them, and so does every other room when a run names its galleries: only what is named moves.
 */
import { NORTHROP } from '../src/model/roche-north/plan.js';
import { SEQUENCE } from '../src/build/sequence.js';
import { Timeline } from '../src/build/timeline.js';
import { arrange, halls } from '../src/model/galleries/arrange.js';
import { CUBICULUM_VIEW, cubiculum } from '../src/model/galleries/cubiculum.js';
import type { GalleryPlacement, GalleryView } from '../src/model/galleries/display.js';
import type { Bench } from '../src/model/galleries/room-hang.js';
import { galleries } from '../src/model/galleries/index.js';
import { GALLERY_OBJECTS } from '../src/model/galleries/objects.js';
import { WORKS } from '../src/model/medieval/works.js';
import { GALLERY_BENCHES, GALLERY_LEFT, GALLERY_PLACEMENTS, GALLERY_VIEWS } from '../src/model/galleries/placements.js';
import { BUILT } from '../src/model/galleries/room-table.js';
import { Site } from '../src/model/galleries/site.js';
import { galleryView, pickerFor } from './gallery-views.js';
import { buildExhibit, GALLERY_STEP_PREFIX } from '../src/model/galleries/steps.js';

/** Store positions to a nanometre. The wall faces come from Float32 matrices and do not need
 * long decimal tails. Keep rotations exact so quarter turns still align with the room axes. */
function coordinates(value: GalleryPlacement | GalleryView): string {
  return JSON.stringify(value, (key: string, v: unknown) =>
    typeof v === 'number' && key !== 'facing' ? Number(v.toFixed(9)) : v);
}

/** Egypt's installations and the medieval displays (including the shelf, tables and case in 303 and 304)
 * use the positions of the architecture that holds them. See src/model/medieval/works.ts. */
const medieval = new Set(GALLERY_OBJECTS.filter((e) => WORKS[e.id] !== undefined).map((e) => e.gallery));
const byHand = (gallery: string): boolean => /^1[0-3]\d$/.test(gallery) || medieval.has(gallery);

/** The whole file anew; of the rooms, those `only` names, or all but those hung by hand. */
export function generate(only: ReadonlySet<string> = new Set()): string {
  const structure = SEQUENCE.filter((s) => !s.id.startsWith(GALLERY_STEP_PREFIX));
  const site = new Site(new Timeline(structure));
  const byGallery = new Map<string, typeof GALLERY_OBJECTS>();
  for (const e of GALLERY_OBJECTS) {
    if (e.id !== CUBICULUM_VIEW.id && e.id !== NORTHROP) byGallery.set(e.gallery, [...(byGallery.get(e.gallery) ?? []), e]);
  }
  const placed: GalleryPlacement[] = [];
  const left: number[] = [];
  const benches: (readonly [gallery: string, ...Bench])[] = [];
  const lines: string[] = [];
  const keeps = new Set<string>();
  let rooms = 1; // The cubiculum is an architectural installation, built separately.
  // The halls without a number come after them, for their benches.
  for (const g of [...galleries(), ...halls()]) {
    const entries = byGallery.get(g.number) ?? (BUILT.has(g.number) ? [] : undefined);
    if (!entries) continue;
    const mine = new Set(entries.map((e) => e.id));
    const kept = only.size > 0 ? !only.has(g.number) : byHand(g.number);
    const got = kept
      ? { placements: GALLERY_PLACEMENTS.filter((p) => mine.has(p.id)), left: GALLERY_LEFT.filter((id) => mine.has(id)), benches: GALLERY_BENCHES.filter(([number]) => number === g.number).map(([, ...bench]) => bench) }
      : arrange(site, g, entries);
    if (kept) keeps.add(g.number);
    placed.push(...got.placements);
    left.push(...got.left);
    benches.push(...got.benches.map((bench) => [g.number, ...bench] as const));
    if (got.placements.length) {
      rooms++;
      lines.push('  ' + got.placements.map((p) => coordinates(p) + ',').join(' '));
    }
    if (got.left.length) console.log(`${g.number}: ${String(got.placements.length)} placed, ${String(got.left.length)} left`);
  }
  if (placed.length === 0 || new Set([CUBICULUM_VIEW.id, NORTHROP, ...placed.map((p) => p.id), ...left]).size !== GALLERY_OBJECTS.length) throw new Error('Incomplete or duplicate gallery objects');
  console.log(`${String(placed.length + 2)} placed in ${String(rooms)} galleries, ${String(left.length)} left of ${String(GALLERY_OBJECTS.length)}`);
  const byId = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
  const built = new Timeline([...structure, {
    id: 'arrangement', title: 'The new displays', chapter: 'koch-plaza-2014',
    build(kit) {
      cubiculum(kit);
      for (const at of placed) {
        const entry = byId.get(at.id);
        if (entry) buildExhibit(kit, { at, entry });
      }
    },
  }]);
  const world = new Site(built);
  const picker = pickerFor(built);
  const views: string[] = [];
  for (const g of galleries()) {
    const entries = byGallery.get(g.number);
    const exhibits = placed.filter((p) => byId.get(p.id)?.gallery === g.number);
    if (!entries || !exhibits.length) continue;
    const before = keeps.has(g.number) ? GALLERY_VIEWS.find((v) => v.number === g.number) : undefined;
    views.push(coordinates(before ?? galleryView(g, entries, exhibits, world, picker)));
  }
  return [
    '// Generated by npm run met-place from the building, gallery outlines and object records. See docs/research/galleries.md.',
    "import type { GalleryPlacement, GalleryView } from './display.js';",
    '',
    'export const GALLERY_PLACEMENTS: readonly GalleryPlacement[] = [',
    ...lines,
    '];',
    '',
    'export const GALLERY_VIEWS: readonly GalleryView[] = [',
    ...views.flatMap((_, i) => i % 8 === 0 ? ['  ' + views.slice(i, i + 8).join(', ') + ','] : []),
    '];',
    '',
    '/** The benches of the rooms: gallery, X, Z, floor, and 1 for one that lies along X. */',
    "export const GALLERY_BENCHES: readonly (readonly [gallery: string, x: number, z: number, floor: number, alongX: 0 | 1])[] = [",
    ...benches.flatMap((_, i) => i % 10 === 0 ? ['  ' + benches.slice(i, i + 10).map((b) => JSON.stringify(b)).join(', ') + ','] : []),
    '];',
    '',
    '/** Objects with no suitable place in their own gallery. */',
    `export const GALLERY_LEFT: readonly number[] = [${left.join(', ')}];`,
    '',
  ].join('\n');
}
