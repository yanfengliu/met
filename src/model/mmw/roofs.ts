/**
 * Roofs of the McKim, Mead & White blocks as they stand today, read from the NYC orthophoto 2018 (ref-plan-ortho, docs/research/exterior-images.md #9),
 * viewed rotated into the grid frame with this area's blocks overlaid (2026-10-11):
 * - north link: flat deck, a brown roof strip over the front galleries, a gridded skylight over gallery 208 (X 62.5..75.8, Z −23.8..−10.0) and light well (3);
 * - north end pavilion: flat deck round the Astor Court (whose 1981 skylight fills its opening), glazed hipped ranges along Fifth Avenue (Z −2.7..+8.4), along
 *   84th Street (X 141..152) and along the Sackler line, a hipped tile roof over the south range (X 89.6..101.6) and a white raised roof east of the court;
 * - Morgan wing: a lower deck round the Arms and Armor Court's gabled clerestory roof, a field of glazed ridges over X 100..117 and light well (5), rooftop plant;
 * - south link: flat deck, glazed ridges over the front range and gallery 153 (X −83.0..−56.6, Z −18.6..−13.7), light well (1) and the mechanical penthouse (exterior.md R6);
 * - south end pavilion: a hipped metal roof from the parapet up to the curb of the Roman court's skylight, whose glass is the 2007 step's.
 * Light wells: exterior.md section 2, open from the floor below to the sky, lined with walls.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';

import type { Kit } from '../../build/types.js';
import { MeshBuilder, ridgeSkylight } from '../lib/index.js';
import { palette } from '../palette.js';
import { END_PARAPET_Y, END_ROOF_Y, LEVEL_2_FRONT, LEVEL_2_NORTH, LINK_ROOF_Y, LINK_TIER, MORGAN_ROOF_Y, PARTY_WALL, SLAB, SOUTH_HIP_RISE, SOUTH_LINK } from './dims.js';
import { DIFFUSER } from './jaharis-plan.js';
import { mmwMaterials } from './materials.js';
import { merged } from './merge.js';
import { addBox, placed } from './shapes.js';
import { ARMOR_COURT, ASTOR_COURT, ROMAN_WELL, subtract, WINGS } from './wings.js';
import type { Rect } from './wings.js';

/** The Arms and Armor Court's clerestory and gabled roof: wider than the court along X, over its end galleries (orthophoto X 52.2..99.5, Z −87..−72). */
export const ARMOR_ROOF: Rect = [52.2, ARMOR_COURT[1], 99.5, ARMOR_COURT[3]];

const NORTH_SKYLIGHT_208: Rect = [62.5, -23.8, 75.8, -10.0];
const NORTH_FRONT_RANGE: Rect = [49.4, -10.95, 88.6, -3.2];
const NORTH_PAVILION_RIDGE: Rect = [90.5, -2.7, 151.4, 8.4];
const NORTH_PAVILION_BACK: Rect = [100.0, -40.5, 151.9, -33.5];
const NORTH_PAVILION_84TH: Rect = [141.0, -33.5, 151.9, -2.7];
const NORTH_PAVILION_TILE: Rect = [89.6, -33.4, 101.6, -2.8];
/** The tile roof's ridge: the hips run in half its width from each end. */
const NORTH_TILE_RIDGE: Rect = [95.55, -27.4, 95.65, -8.8];
const NORTH_TILE_RISE = 3.0;
const NORTH_PAVILION_WHITE: Rect = [133.6, -24.2, 141.0, -2.8];
const MORGAN_RIDGES: Rect = [100.0, -95.2, 117.2, -41.3];
const SOUTH_SKYLIGHT_153: Rect = [-83.0, -18.6, -56.6, -13.7];
const SOUTH_FRONT_RANGE: Rect = [-87.5, -10.0, -50.0, -3.4];
/** The mechanical penthouse behind the south link (exterior.md [R6]: X −89..−51, Z −65..−35), from the party walls' inner faces on X −88.1 and on the link's park end. */
const SOUTH_PENTHOUSE: Rect = [-87.3, SOUTH_LINK.z0 + PARTY_WALL, -62.0, -41.0];

const WELL_WALL = 0.4;

function deck(kit: Kit, material: Material, rects: readonly Rect[], holes: readonly Rect[], top: number): void {
  for (const rect of rects) for (const [x0, z0, x1, z1] of subtract(rect, holes)) addBox(kit, material, x0, top - SLAB, z0, x1, top, z1);
}

/** Walls round a light well or opening, from `y0` to `y1`, standing just inside its edges. */
function lining(kit: Kit, [x0, z0, x1, z1]: Rect, y0: number, y1: number): void {
  const t = WELL_WALL;
  addBox(kit, palette.limestone, x0, y0, z0, x1, y1, z0 + t);
  addBox(kit, palette.limestone, x0, y0, z1 - t, x1, y1, z1);
  addBox(kit, palette.limestone, x0, y0, z0 + t, x0 + t, y1, z1 - t);
  addBox(kit, palette.limestone, x1 - t, y0, z0 + t, x1, y1, z1 - t);
}

/** A glazed ridge over a rectangle, its ridge along X or Z, standing on the deck at `y`. */
interface Ridge {
  readonly rect: Rect;
  readonly y: number;
  readonly alongX: boolean;
  readonly pitch: number;
}

/** A step's glazed ridges as one frame geometry and one glass geometry (one instanced mesh each), placed in world coordinates. */
function ridges(kit: Kit, key: string, list: readonly Ridge[]): void {
  const frames: [BufferGeometry, Matrix4][] = [];
  const panes: [BufferGeometry, Matrix4][] = [];
  for (const { rect: [x0, z0, x1, z1], y, alongX, pitch } of list) {
    const across = alongX ? z1 - z0 : x1 - x0;
    const length = alongX ? x1 - x0 : z1 - z0;
    const bays = Math.max(2, Math.round(length / 2.4));
    const g = ridgeSkylight({ width: across, length, pitch, bays, curbHeight: 0.35 });
    const m = placed((x0 + x1) / 2, y, (z0 + z1) / 2, alongX ? Math.PI / 2 : 0);
    frames.push([g.frame, m]);
    panes.push([g.glass, m]);
  }
  const identity = new Matrix4();
  kit.add(merged(key + '-frames', frames), palette.metalDark, identity);
  kit.add(merged(key + '-glass', panes), palette.glass, identity);
}

const wing = (block: string): (typeof WINGS)[number] => {
  const found = WINGS.find((w) => w.block === block);
  if (found === undefined) throw new Error(`roofs: no wing for block "${block}"; wings.ts names north-e, north-h, north-f, south-j and south-k.`);
  return found;
};
const interior = (block: string): readonly Rect[] => wing(block).storeys.find((s) => s.level === '1')?.slab ?? [];

let northTile: ReturnType<MeshBuilder['build']> | null = null;

/** The north campaign's roofs (the Arms and Armor Court's clerestory roof is its own step). */
export function buildNorthRoofs(kit: Kit): void {
  const e = interior('north-e');
  const well3 = wing('north-e').lightWells[0]?.rect;
  const eHoles = [NORTH_SKYLIGHT_208, NORTH_FRONT_RANGE, ...(well3 === undefined ? [] : [well3])];
  deck(kit, mmwMaterials.roofDeck, e, eHoles, LINK_ROOF_Y);
  deck(kit, palette.roofLead, [NORTH_FRONT_RANGE], [], LINK_ROOF_Y + 0.25);
  if (well3 !== undefined) lining(kit, well3, LEVEL_2_FRONT, LINK_ROOF_Y + 0.6);

  const h = interior('north-h');
  deck(kit, mmwMaterials.roofDeck, h, [ASTOR_COURT, NORTH_PAVILION_RIDGE, NORTH_PAVILION_BACK, NORTH_PAVILION_84TH], END_ROOF_Y);
  deck(kit, mmwMaterials.roofDeck, [NORTH_PAVILION_RIDGE, NORTH_PAVILION_BACK, NORTH_PAVILION_84TH], [], END_ROOF_Y - 0.6);
  lining(kit, ASTOR_COURT, END_ROOF_Y - SLAB, END_ROOF_Y + 0.5);
  northTile ??= hipRing(NORTH_PAVILION_TILE, NORTH_TILE_RIDGE, END_ROOF_Y, NORTH_TILE_RISE).build();
  kit.add(northTile, mmwMaterials.roofTile, new Matrix4());
  const [rx0r, rz0r, rx1r, rz1r] = NORTH_TILE_RIDGE;
  addBox(kit, mmwMaterials.roofTile, rx0r - 0.15, END_ROOF_Y + NORTH_TILE_RISE - 0.1, rz0r - 0.1, rx1r + 0.15, END_ROOF_Y + NORTH_TILE_RISE + 0.12, rz1r + 0.1);
  const [wx0, wz0, wx1, wz1] = NORTH_PAVILION_WHITE;
  addBox(kit, palette.plaster, wx0, END_ROOF_Y, wz0, wx1, END_ROOF_Y + 1.2, wz1);

  const f = interior('north-f');
  const well5 = wing('north-f').lightWells[0]?.rect;
  deck(kit, mmwMaterials.roofDeck, f, [ARMOR_ROOF, MORGAN_RIDGES, ...(well5 === undefined ? [] : [well5])], MORGAN_ROOF_Y);
  deck(kit, mmwMaterials.roofDeck, [MORGAN_RIDGES], [], MORGAN_ROOF_Y - 0.4);
  const count = 13;
  const [rx0, rz0, rx1, rz1] = MORGAN_RIDGES;
  const pitchWidth = (rz1 - rz0) / count;
  ridges(
    kit,
    'north-ridges',
    [
      { rect: NORTH_SKYLIGHT_208, y: LINK_ROOF_Y, alongX: false, pitch: 16 },
      { rect: NORTH_PAVILION_RIDGE, y: END_ROOF_Y - 0.6, alongX: true, pitch: 24 },
      { rect: NORTH_PAVILION_BACK, y: END_ROOF_Y - 0.6, alongX: true, pitch: 26 },
      { rect: NORTH_PAVILION_84TH, y: END_ROOF_Y - 0.6, alongX: false, pitch: 26 },
      ...Array.from({ length: count }, (_, k): Ridge => ({ rect: [rx0, rz0 + k * pitchWidth, rx1, rz0 + (k + 1) * pitchWidth], y: MORGAN_ROOF_Y - 0.4, alongX: true, pitch: 32 })),
    ],
  );
  if (well5 !== undefined) lining(kit, well5, LEVEL_2_NORTH, MORGAN_ROOF_Y + 0.6);
  // Steps up from the Morgan wing's lower deck to the link's coping and the pavilion's parapet.
  addBox(kit, palette.limestone, 49.4, MORGAN_ROOF_Y - SLAB, -38.5, 88.6, LINK_TIER.top + 0.35, -37.9);
  addBox(kit, palette.limestone, 88.6, MORGAN_ROOF_Y - SLAB, -41.3, 118.0, END_PARAPET_Y, -40.7);
  // Rooftop plant over the auditorium and the court's north end (orthophoto).
  for (let k = 0; k < 6; k += 1) addBox(kit, mmwMaterials.plant, 55.5 + k * 4.0, MORGAN_ROOF_Y, -49.0, 58.3 + k * 4.0, MORGAN_ROOF_Y + 2.2, -43.5);
  for (const [x, z] of [[88.5, -62.5], [93.5, -62.5], [88.5, -55.5], [93.5, -55.5]] as const) addBox(kit, mmwMaterials.plant, x - 2.2, MORGAN_ROOF_Y, z - 2.2, x + 2.2, MORGAN_ROOF_Y + 1.6, z + 2.2);
}

/** The south end pavilion's hipped roof: four slopes from the eave rectangle at `y0` up to the opening's rectangle at `y0 + rise`, with undersides and edges. */
function hipRing(outer: Rect, inner: Rect, y0: number, rise: number): MeshBuilder {
  const b = new MeshBuilder();
  const t = 0.3;
  const [ox0, oz0, ox1, oz1] = outer;
  const [ix0, iz0, ix1, iz1] = inner;
  const y1 = y0 + rise;
  const o = [new Vector3(ox0, y0, oz1), new Vector3(ox1, y0, oz1), new Vector3(ox1, y0, oz0), new Vector3(ox0, y0, oz0)];
  const i = [new Vector3(ix0, y1, iz1), new Vector3(ix1, y1, iz1), new Vector3(ix1, y1, iz0), new Vector3(ix0, y1, iz0)];
  const down = (v: Vector3): Vector3 => v.clone().setY(v.y - t);
  for (let k = 0; k < 4; k += 1) {
    const a = o[k] ?? new Vector3();
    const c = o[(k + 1) % 4] ?? new Vector3();
    const ia = i[k] ?? new Vector3();
    const ic = i[(k + 1) % 4] ?? new Vector3();
    // Top slope (counter-clockwise seen from above), underside, the eave's edge facing out, the opening's edge facing in.
    b.polygon([a, c, ic, ia]);
    b.polygon([down(ia), down(ic), down(c), down(a)]);
    b.polygon([down(a), down(c), c, a]);
    b.polygon([ia, ic, down(ic), down(ia)]);
  }
  return b;
}

let southHip: ReturnType<MeshBuilder['build']> | null = null;

/** The south campaign's roofs. */
export function buildSouthRoofs(kit: Kit): void {
  const j = interior('south-j');
  const well1 = wing('south-j').lightWells[0]?.rect;
  deck(kit, mmwMaterials.roofDeck, j, [SOUTH_SKYLIGHT_153, SOUTH_FRONT_RANGE, ...(well1 === undefined ? [] : [well1])], LINK_ROOF_Y);
  deck(kit, mmwMaterials.roofDeck, [SOUTH_FRONT_RANGE], [], LINK_ROOF_Y - 0.5);
  // Only the thin diffuser sits below the ridges of Gallery 153. A
  // full 45 cm floor slab here would pass right through the coffers.
  const [ax, az, bx, bz] = SOUTH_SKYLIGHT_153;
  addBox(kit, mmwMaterials.roofDeck, ax, DIFFUSER - .016, az, bx, DIFFUSER, bz);
  ridges(
    kit,
    'south-ridges',
    [
      { rect: SOUTH_SKYLIGHT_153, y: DIFFUSER, alongX: true, pitch: 28 },
      { rect: SOUTH_FRONT_RANGE, y: LINK_ROOF_Y - 0.5, alongX: true, pitch: 22 },
    ],
  );
  if (well1 !== undefined) lining(kit, well1, LEVEL_2_FRONT, LINK_ROOF_Y + 0.6);
  const [px0, pz0, px1, pz1] = SOUTH_PENTHOUSE;
  addBox(kit, mmwMaterials.plant, px0, LINK_ROOF_Y, pz0, px1, LINK_ROOF_Y + 3.6, pz1);
  addBox(kit, palette.roofLead, px0 - 0.2, LINK_ROOF_Y + 3.6, pz0 - 0.2, px1 + 0.2, LINK_ROOF_Y + 3.9, pz1 + 0.2);

  // The end pavilion: a flat strip on the link's side, then the hipped roof round the court's opening.
  addBox(kit, mmwMaterials.roofDeck, -89.3, END_ROOF_Y - SLAB, -37.7, -88.1, END_ROOF_Y, -3.1);
  const outer: Rect = [-150.41, -37.7, -89.3, 8.65];
  southHip ??= hipRing(outer, ROMAN_WELL, END_ROOF_Y + 0.4, SOUTH_HIP_RISE).build();
  kit.add(southHip, palette.roofLead, placed(0, 0, 0));
  // The second-floor galleries' ceiling under the hip, open over the court's light well.
  deck(kit, mmwMaterials.roofDeck, [outer], [ROMAN_WELL], END_ROOF_Y);
  // Lining the well up to the hip's opening, its inner faces flush with the second floor's well walls (0.225 m inside the line).
  const [wx0, wz0, wx1, wz1] = ROMAN_WELL;
  const grow = WELL_WALL - 0.225;
  lining(kit, [wx0 - grow, wz0 - grow, wx1 + grow, wz1 + grow], END_ROOF_Y - SLAB, END_ROOF_Y + 0.4 + SOUTH_HIP_RISE);
}
