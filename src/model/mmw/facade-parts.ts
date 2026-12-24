/**
 * Geometries of the McKim, Mead & White fronts. The windows and doors fill openings in a continuous wall on each straight run.
 * The windows, doors and archivolts share their geometries across bays of a kind (docs/design/spec.md, Batching).
 *
 * Wall-module frame (the parts library's wall.ts): origin at the bottom centre of the front face, the wall spans y from 0 (the foot, under the ground floor)
 * to wallHeight(tier) (the tier's wall top: the links' cornice top, the pavilions' parapet) and z from −OUTER_WALL to 0. World heights are converted with `local`.
 */
import { Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { doorUnit, MeshBuilder, sweep, wall, windowUnit } from '../lib/index.js';
import type { DoorParts, Opening, Rustication, WindowParts } from '../lib/index.js';
import { cached } from '../lib/cache.js';
import { CORNICE_BANDS } from '../lib/profiles.js';
import {
  ARCH_CROWN_Y,
  ARCH_SILL_Y,
  ARCH_WIDTH,
  ATTIC_PANEL_WIDTH,
  BASE_WINDOW_HEIGHT,
  BASE_WINDOW_SILL_Y,
  BASE_WINDOW_WIDTH,
  ENTABLATURE_Y,
  LEVEL_G,
  NICHE_CROWN_Y,
  NICHE_DEPTH,
  NICHE_SILL_Y,
  NICHE_WIDTH,
  OUTER_WALL,
  RUSTICATION_COURSE,
  SLAB,
  WATER_TABLE_Y,
} from './dims.js';
import type { Tier } from './dims.js';
import type { Bay, Run } from './facade-layout.js';

/** The foot of the outer walls: under the ground-floor slab, below every grade along the front. */
export const WALL_FOOT_Y = LEVEL_G - SLAB;
/** Height of a wall module from its foot to its tier's wall top. */
export const wallHeight = (tier: Tier): number => tier.wallTop - WALL_FOOT_Y;
/** A world height as a height above the wall foot. */
export const local = (y: number): number => y - WALL_FOOT_Y;

/** The door in a link's middle bay: grade-level opening. E: the map's 81st Street entrance sits in the south link's middle bay (X −74.3). */
export const DOOR_TOP_Y = 3.0;
export const DOOR_WIDTH = 2.0;
/** The door unit's height: from 0.4 m below grade, hidden by the plaza, to the opening's head. */
export const DOOR_HEIGHT = DOOR_TOP_Y + 0.4;

/** Channelled joints over the base storey, from below grade up to the water table ([D12]). */
const RUSTICATION: Rustication = { course: RUSTICATION_COURSE, joint: 0.05, depth: 0.04, start: local(-1.5), stop: local(WATER_TABLE_Y - 0.6) };

const archOpening: Opening = { shape: 'arch', y: local(ARCH_SILL_Y), width: ARCH_WIDTH, height: ARCH_CROWN_Y - ARCH_SILL_Y };
const baseWindow: Opening = { y: local(BASE_WINDOW_SILL_Y), width: BASE_WINDOW_WIDTH, height: BASE_WINDOW_HEIGHT };
const atticPanel = (width: number, tier: Tier): Opening => ({ y: local(tier.atticPanelY), width, height: tier.atticPanelHeight, depth: 0.1 });

/** Windows, doors, niches and blind attic panels in one bay. Piers continue the wall's rustication. */
function openingsOf(bay: Bay, tier: Tier): readonly Opening[] {
  switch (bay.kind) {
    case 'pier':
      return [];
    case 'end':
      return [baseWindow, { shape: 'arch', y: local(NICHE_SILL_Y), width: NICHE_WIDTH, height: NICHE_CROWN_Y - NICHE_SILL_Y, depth: NICHE_DEPTH }, atticPanel(Math.min(bay.width - 3, 7.2), tier)];
    case 'door':
      return [{ y: 0, width: DOOR_WIDTH, height: local(DOOR_TOP_Y) }, archOpening, atticPanel(ATTIC_PANEL_WIDTH, tier)];
    case 'arch':
    case 'giant':
      return [baseWindow, archOpening, atticPanel(ATTIC_PANEL_WIDTH, tier)];
  }
}

/** Cut all the openings together. A channel now runs unbroken to a reveal or a corner, with no pair of buried ends between bays. */
export function frontWall(r: Run): { readonly geometry: BufferGeometry; readonly centre: number } {
  const width = r.line.length + r.extendStart + r.extendEnd;
  const centre = width / 2 - r.extendStart;
  const openings: Opening[] = [];
  let start = 0;
  for (const bay of r.bays) {
    const x = start + bay.width / 2 - centre;
    for (const opening of openingsOf(bay, r.tier)) openings.push({ ...opening, x });
    start += bay.width;
  }
  return { geometry: wall({ width, height: wallHeight(r.tier), thickness: OUTER_WALL, openings, rustication: RUSTICATION, detail: 'high' }), centre };
}

/** How wide the frames of the arched and of the base windows are, metres. */
export const ARCH_FRAME = 0.1, BASE_FRAME = 0.08;

/** The bronze arched window of the main storey: three lights, a transom at the springing, glazing bars. */
export function archWindow(): WindowParts {
  return windowUnit({ width: ARCH_WIDTH, height: ARCH_CROWN_Y - ARCH_SILL_Y, shape: 'arch', cols: 3, rows: 4, frame: ARCH_FRAME, bar: 0.05 });
}

/** The base-storey window behind its grille. */
export function baseWindowUnit(): WindowParts {
  return windowUnit({ width: BASE_WINDOW_WIDTH, height: BASE_WINDOW_HEIGHT, cols: 4, rows: 5, frame: BASE_FRAME, bar: 0.04 });
}

/** The link door: bronze, two leaves, a transom light. */
export function linkDoor(): DoorParts {
  return doorUnit({ width: DOOR_WIDTH, height: DOOR_HEIGHT, leaves: 2, panels: 4 });
}

/**
 * E42's three fasciae step out over the intrados. Use the same twenty chords as the reveals in frontWall, including
 * the two springing points. An independent sweep can leave a visible line of bright wall between the two curves.
 */
function archBand(span: number, band: number, projection: number): BufferGeometry {
  return cached('mmw-archivolt', { span, band, projection }, () => {
    const b = new MeshBuilder();
    const section = [
      [0, 0], [1, 0], [0.946, 1], [0.62, 1], [0.60, 0.822], [0.32, 0.822], [0.30, 0.66], [0, 0.66],
    ] as const;
    const profile = section.map(([r, z]) => [span / 2 + r * band, z * projection] as const);
    const bands = profile.map(([r, z]) => Array.from({ length: 21 }, (_, k) => {
      const a = Math.PI * k / 20;
      return new Vector3(r * Math.cos(a), k === 20 ? 0 : r * Math.sin(a), z);
    }));
    for (let k = 0; k < bands.length; k++) b.grid([bands[k] ?? [], bands[(k + 1) % bands.length] ?? []]);
    for (const side of [-1, 1]) {
      b.planar(profile.map(([x, z]) => [side * x, z]), [], new Vector3(), new Vector3(1, 0, 0), new Vector3(0, 0, 1));
    }
    return b.build();
  });
}

export function windowArchivolt(): BufferGeometry {
  return archBand(ARCH_WIDTH, 0.34, 0.12);
}

export function nicheArchivolt(): BufferGeometry {
  return archBand(NICHE_WIDTH, 0.42, 0.14);
}

/** E42 and E43. A projecting S-shaped console hangs beneath a square cap. A ridge down the front turns in at the foot. */
export function crownKeystone(): BufferGeometry {
  const h = ENTABLATURE_Y - ARCH_CROWN_Y;
  return cached('mmw-console', { h }, () => {
    const b = new MeshBuilder();
    // Height as a fraction of h, half-width, depth and relief (the last three in metres).
    const section = [
      [0, 0.152, 0.192, 0.012], [0.089, 0.169, 0.252, 0.033], [0.214, 0.172, 0.215, -0.022],
      [0.401, 0.184, 0.201, 0.064], [0.624, 0.204, 0.265, 0.104],
      [0.779, 0.221, 0.396, 0.042], [0.91, 0.235, 0.363, 0.016],
    ] as const;
    const rings = section.map(([y, w, depth, ridge]) => [
      new Vector3(-w, h * y, depth), new Vector3(0, h * y, depth + ridge),
      new Vector3(w, h * y, depth), new Vector3(w, h * y, 0), new Vector3(-w, h * y, 0),
    ] as const);
    b.grid(rings.map(([l, c]) => [l, c]));
    b.grid(rings.map(([, c, r]) => [c, r]));
    b.grid(rings.map(([l, , r, a, d]) => [r, a, d, l]), { flat: true });
    b.polygon([...(rings[0] ?? [])].reverse());
    b.polygon(rings.at(-1) ?? []);
    b.box([-0.265, h * 0.91, 0], [0.265, h, 0.433]);
    return b.build();
  });
}

/** The concave soffit and curled nose of the pavilion's 428 modillions (exterior-images.md #E42).
 * Station and width as in corniceRun. Put the samples on the turns of the scroll and share the normals along the curved underside.
 */
export function pavilionScroll(tier: Tier): BufferGeometry {
  return cached('mmw-pavilion-scroll', tier, () => {
    const band = CORNICE_BANDS.modillion;
    const h = (tier.top - tier.corniceY) * (band.y1 - band.y0);
    const length = (band.reach - band.d) * tier.projection;
    const half = length / 6.4;
    const profile = [
      [0, 0], [0, -0.866], [0.154, -1], [0.51, -0.875], [0.82, -0.5],
      [0.95, -0.427], [1, -0.25], [0.95, -0.073], [0.82, 0],
    ] as const;
    const points = profile.map(([z, y]) => [z * length, y * h] as const);
    return sweep({ closed: true, points }, [[-half, 0, 0], [half, 0, 0]], { profileCreaseDeg: 80 });
  });
}

/** Extrudes an outline in the (x, y) plane, either way round, from z = −depth/2 to +depth/2, with its sides, every face looking out. */
export function extrudeOutline(b: MeshBuilder, given: readonly (readonly [number, number])[], depth: number): void {
  // The caps face out either way round (`planar`); the sides only round a counter-clockwise outline, so a clockwise one is turned.
  const twice = given.reduce((sum, [x, y], k) => {
    const [nx, ny] = given[(k + 1) % given.length] ?? [x, y];
    return sum + x * ny - nx * y;
  }, 0);
  const outline = twice < 0 ? [...given].reverse() : given;
  const h = depth / 2;
  b.planar(outline, [], new Vector3(0, 0, h), new Vector3(1, 0, 0), new Vector3(0, 1, 0));
  b.planar(
    outline.map(([x, y]) => [x, -y] as const),
    [],
    new Vector3(0, 0, -h),
    new Vector3(1, 0, 0),
    new Vector3(0, -1, 0),
  );
  for (let k = 0; k < outline.length; k += 1) {
    const p = outline[k];
    const q = outline[(k + 1) % outline.length];
    if (p === undefined || q === undefined) continue;
    b.polygon([new Vector3(p[0], p[1], h), new Vector3(p[0], p[1], -h), new Vector3(q[0], q[1], -h), new Vector3(q[0], q[1], h)]);
  }
}
