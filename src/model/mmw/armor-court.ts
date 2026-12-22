/**
 * The Arms and Armor Court (gallery 371), the central hall of the Morgan wing (Wing F), opened in March 1910 as the Wing of Decorative Arts; arms and armour
 * moved in in 1956; the architecture was restored in 1991 (interior.md, The Arms and Armor Court; Heckscher p. 48).
 * Plan (map, world frame): X 57.15..92.6 by Z −86.0..−72.8, open from the main floor to its vault over exactly its own footprint; doors in the long walls
 * (map gaps at X 65.9, 74.9, 83.8); an 8 m opening at each end with a pair of columns (X 57.17 and 92.59, Z −80.85 and −77.97); the end bays open to the
 * second-floor galleries as balconies, the north one carrying an organ case (P7).
 * Section: 67 ft (20.4 m) from the floor to the vault's crown (Heckscher p. 48): a plain, slightly stilted barrel vault springing from the court's cornice, pierced by
 * ten tall round-headed windows, five a side, about 7 m apart, rising from the cornice into the vault as lunettes (P7, viewed 2026-10-11). Gabled metal roof over it
 * (NYC orthophoto 2018: X 52.2..99.5).
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { armourDetail, armourFarGeometry, armourFarMaterial, armourProxyMaterial, armourProxyMatrix } from '../collection/armour/far.js';
import { FIT_OUT, artworkKit } from '../collection/fit-out.js';
import { unitBox } from '../collection/kinds.js';
import { balustrade, MeshBuilder, moulding, surround, wall, windowUnit } from '../lib/index.js';
import { palette } from '../palette.js';
import { banner, chandelier, mountedArmour, organCase } from './armor-figures.js';
import { balconyBaluster, courtColumn } from './court-columns.js';
import { extrudeOutline } from './facade-parts.js';
import { lunetteVault } from './lunette-vault.js';
import { merged } from './merge.js';
import { LEVEL_1, LEVEL_2_NORTH, MORGAN_ROOF_Y, SLAB } from './dims.js';
import { mmwMaterials } from './materials.js';
import { ARMOR_ROOF } from './roofs.js';
import { addBox, boxMatrix, inwardLoop, placed, UNIT_BOX } from './shapes.js';
import { ARMOR_COURT } from './wings.js';

const [X0, Z0, X1, Z1] = ARMOR_COURT;
const CX = (X0 + X1) / 2;
const CZ = (Z0 + Z1) / 2;
const SPAN = Z1 - Z0;
const LENGTH = X1 - X0;
/** The vault: crown 20.4 m above the floor (Heckscher p. 48), springing just above the court's cornice. E: springing from P7's proportions. */
const VAULT_CROWN_Y = LEVEL_1 + 20.4;
const VAULT_SPRING_Y = MORGAN_ROOF_Y + 1.65;
const VAULT_RISE = VAULT_CROWN_Y - VAULT_SPRING_Y;
/** Clerestory: walls from the galleries' roof to the eaves; the windows' sills just above the springing, their heads rising into the vault (P7). E. */
const CLERESTORY_FOOT = MORGAN_ROOF_Y - SLAB;
const EAVES_Y = VAULT_SPRING_Y + 4.4;
const CLERESTORY_T = 0.8;
const WINDOW_WIDTH = 3.6;
const WINDOW_SILL = VAULT_SPRING_Y + 0.2;
const WINDOW_JAMB = VAULT_SPRING_Y + 1.6;
const WINDOW_HEIGHT = WINDOW_JAMB + WINDOW_WIDTH / 2 - WINDOW_SILL;
const WINDOWS = 5;
/** Steep enough that the roof's underside clears the vault everywhere. */
const ROOF_PITCH_DEG = 34;
/** The doors in the long walls (map gaps) and the end openings' column pairs (map columns). */
const DOOR_X = [65.9, 74.9, 83.8] as const;
const END_COLUMNS_Z = [-80.85, -77.97] as const;
const COLUMN_D = 0.7;
const COLUMN_H = LEVEL_2_NORTH - SLAB - 0.75 - LEVEL_1;

const windowX = (k: number): number => X0 + (LENGTH * (k + 0.5)) / WINDOWS;

/**
 * The parade's armours for man and horse on the platform, facing south toward the court's entrance from the Great Hall side (P7), in two ranks of
 * two as the court's photographs of 2025 show them (interior-images.md #104 and #105): each one's place on the court's axis and its step to the
 * side, 0.95 m either side of the axis, the horse on the riders' left in each rank 0.6 m behind the one on their right (read on #105). In front, on
 * the riders' right, the armour for man and horse 35739 (its man Kunz Lochner's), and on their left the one presumably made for Baron Pankraz von
 * Freyberg (Met object 22874), both built as themselves by the armour kit (../collection/armour/mounted.ts); behind them, where the unidentified
 * horse and 22757 stand, two of the generic figure (./armor-figures.ts `mountedArmour`).
 */
const RIDERS = [[70.9, -0.95], [71.5, 0.95], [75.8, -0.95], [76.4, 0.95]] as const;
const RIDER_Y = LEVEL_1 + 0.36;
/**
 * The parade's stage as the court's 2025 photographs show it (interior-images.md #104 and #105), measured against the riders standing on it: its
 * outline at the paving (X0, Z0, X1, Z1, world metres), from 1.65 m before 35739's front hoof (#104, through a camera solved on the door at X 74.9
 * and the stage's sides) to 2.2 m behind the back rank's rear horse (#105, the ranks' spacing as the rule), 2.4 m either side of the axis; a band STAGE_BAND wide
 * sloping up to a flat strip STAGE_STRIP_Y over LEVEL_1, and a riser STAGE_RISER in from the outline carrying the deck at RIDER_Y. A visitor walks
 * up it as onto the platform it replaces (0.33 m over the paving, within the walker's step).
 */
const STAGE = [68.9, CZ - 2.4, 78.6, CZ + 2.4] as const;
const STAGE_BAND = 0.45;
const STAGE_STRIP_Y = 0.26;
const STAGE_RISER = 0.65;
const RIDER_TURN = Math.PI;
/** A kit armour's Met object ID and its place: its frame's origin (the horse's middle, hooves on the platform) and its turn about the vertical. */
export interface KitRider {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: number;
}
export const LOCHNER = { id: FIT_OUT.lochnerArmour, x: RIDERS[0][0], y: RIDER_Y, z: CZ + RIDERS[0][1], turn: RIDER_TURN } as const;
export const FREYBERG = { id: FIT_OUT.freybergArmour, x: RIDERS[1][0], y: RIDER_Y, z: CZ + RIDERS[1][1], turn: RIDER_TURN } as const;

/**
 * A kit armour as the collection places one (../collection/place.ts), each piece tagged with its object ID, a fit-out piece of the court
 * (../collection/fit-out.ts `artworkKit`): its walk proxy, then its far form declaring its detailed form.
 */
export function addKitRider(kit: Kit, rider: KitRider): void {
  const pieces = artworkKit(kit, rider.id);
  const at = placed(rider.x, rider.y, rider.z, rider.turn);
  pieces.add(unitBox(), armourProxyMaterial, at.clone().multiply(armourProxyMatrix(rider.id)));
  pieces.addDetailed(armourFarGeometry(rider.id), armourFarMaterial, at, null, armourDetail(rider.id));
}

function buildFloor(kit: Kit): void {
  addBox(kit, mmwMaterials.armorFloor, X0, LEVEL_1, Z0, X1, LEVEL_1 + 0.03, Z1);
  // The parade's stage (STAGE): the band up from the paving, the strip inside it, the riser, and the deck on it, its edge 1 cm proud of the riser.
  const [sx0, sz0, sx1, sz1] = STAGE;
  kit.add(stageBand(), mmwMaterials.armorBand, new Matrix4());
  addBox(kit, mmwMaterials.armorPlatform, sx0 + STAGE_BAND, LEVEL_1, sz0 + STAGE_BAND, sx1 - STAGE_BAND, LEVEL_1 + STAGE_STRIP_Y, sz1 - STAGE_BAND);
  addBox(kit, mmwMaterials.armorFloor, sx0 + STAGE_RISER, LEVEL_1 + STAGE_STRIP_Y, sz0 + STAGE_RISER, sx1 - STAGE_RISER, RIDER_Y - 0.02, sz1 - STAGE_RISER);
  const lip = STAGE_RISER - 0.01;
  addBox(kit, mmwMaterials.armorPlatform, sx0 + lip, RIDER_Y - 0.02, sz0 + lip, sx1 - lip, RIDER_Y, sz1 - lip);
}

/**
 * The stage's band, one closed piece in world metres: from the stage's outline at the paving (a 3 cm skirt down into it to LEVEL_1) it slopes up and
 * in by STAGE_BAND to the strip's height, then drops inside to LEVEL_1.
 */
function stageBand(): BufferGeometry {
  const [x0, z0, x1, z1] = STAGE;
  const ring = (inset: number, y: number): Vector3[] =>
    [new Vector3(x0 + inset, y, z0 + inset), new Vector3(x1 - inset, y, z0 + inset), new Vector3(x1 - inset, y, z1 - inset), new Vector3(x0 + inset, y, z1 - inset)];
  const foot = ring(0, LEVEL_1 + 0.03);
  const base = ring(0, LEVEL_1);
  const top = ring(STAGE_BAND, LEVEL_1 + STAGE_STRIP_Y);
  const inner = ring(STAGE_BAND, LEVEL_1);
  const middle = new Vector3((x0 + x1) / 2, LEVEL_1, (z0 + z1) / 2);
  const b = new MeshBuilder();
  // A flat face, wound to face `outward`.
  const face = (points: readonly Vector3[], outward: Vector3): void => {
    const [p0, p1, p2] = [points[0], points[1], points[2]].map((p) => p ?? middle) as [Vector3, Vector3, Vector3];
    const n = new Vector3().subVectors(p1, p0).cross(new Vector3().subVectors(p2, p0));
    b.polygon(n.dot(outward) >= 0 ? points : [...points].reverse());
  };
  for (let k = 0; k < 4; k++) {
    const j = (k + 1) % 4;
    const [f0, f1, t0, t1, b0, b1, i0, i1] = [foot[k], foot[j], top[k], top[j], base[k], base[j], inner[k], inner[j]].map((p) => p ?? middle) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
    const out = new Vector3().addVectors(f0, f1).multiplyScalar(0.5).sub(middle).setY(0);
    face([f0, f1, t1, t0], out.clone().setY(1));
    face([b0, b1, f1, f0], out);
    face([b0, b1, i1, i0], new Vector3(0, -1, 0));
    face([i0, i1, t1, t0], out.clone().negate());
  }
  return b.build();
}

/** Column pairs in the end openings, door surrounds, the balconies' fascia and balustrades, and the impost cornice under the vault. */
function buildArcades(kit: Kit): void {
  const trim: [BufferGeometry, Matrix4][] = [];
  const shaft = courtColumn('armour', COLUMN_D, COLUMN_H);
  for (const x of [X0, X1]) {
    for (const z of END_COLUMNS_Z) {
      // In P7 the volute faces look down the long axis of the court.
      kit.add(shaft, palette.limestone, placed(x, LEVEL_1, z, Math.PI / 2));
    }
    // The beam over each end opening, carried by the columns.
    trim.push([UNIT_BOX, boxMatrix(x - 0.45, LEVEL_1 + COLUMN_H, Z0 + 2.55, x + 0.45, LEVEL_2_NORTH - SLAB, Z1 - 2.6)]);
  }
  const door = surround({ width: 1.75, height: 4.2, head: 'cornice', trim: 0.3 });
  for (const x of DOOR_X) {
    trim.push([door, placed(x, LEVEL_1, Z0)], [door, placed(x, LEVEL_1, Z1, Math.PI)]);
  }
  // Turned stone balusters on both balconies (P7). The plinth and handrail set the clear height of the urns.
  const height = 1.05, plinthHeight = 0.16, railHeight = 0.15;
  const rail = balustrade({ length: SPAN - 0.9, height, plinthHeight, railHeight, balusterSpacing: 0.32 });
  const urn = balconyBaluster(height - plinthHeight - railHeight, 0.196);
  for (const [x, turn] of [[X0 + 0.25, -Math.PI / 2], [X1 - 0.25, Math.PI / 2]] as const) {
    const m = placed(x, LEVEL_2_NORTH, CZ, turn);
    trim.push([rail.rail, m], [rail.plinth, m], [rail.posts, m]);
    for (const at of rail.balusters) trim.push([urn, m.clone().multiply(at)]);
  }
  // Inside the court the mouldings hang inward from a clockwise loop.
  const loop = (y: number): [number, number, number][] => inwardLoop(ARMOR_COURT, y);
  const identity = new Matrix4();
  const lines = merged('armor-court-mouldings', [
    ...trim,
    [moulding({ profile: 'string-course', path: loop(LEVEL_2_NORTH - SLAB - 0.15), closed: true, height: 0.75, projection: 0.35 })],
    [moulding({ profile: 'cornice-plain', path: loop(VAULT_SPRING_Y - 0.6), closed: true, height: 0.6, projection: 0.5 })],
  ]);
  kit.add(lines, palette.limestone, identity);
  // The end walls over the balconies, from the galleries' ceiling to the vault's springing.
  for (const x of [X0, X1]) addBox(kit, palette.plaster, x - 0.3, CLERESTORY_FOOT, Z0, x + 0.3, VAULT_SPRING_Y, Z1);
}

/** The procession of mounted armours, the banners on the long walls, two ring chandeliers, glazed cases and the organ case on the north balcony. */
function buildParade(kit: Kit): void {
  const rider = mountedArmour();
  const dark = merged('armor-rider-dark', [[rider.horse], [rider.lance]]);
  // The front rank, the kit's armours: 22874 first, as it was added alone before 35739 joined it.
  addKitRider(kit, FREYBERG);
  addKitRider(kit, LOCHNER);
  // The back rank, the generic figure, both in one cloth: placeholders both, and neither colour is the photographs', which show riderless horses
  // in steel bards there (interior-images.md #105). One cloth draws their caparisons in one mesh, as the wing's 162 meshes need.
  RIDERS.forEach(([x, dz], i) => {
    if (i < 2) return;
    const m = placed(x, RIDER_Y, CZ + dz, RIDER_TURN);
    kit.add(dark, palette.metalDark, m);
    kit.add(rider.armour, mmwMaterials.steel, m);
    kit.add(rider.caparison, mmwMaterials.clothRed, m);
  });
  // Heraldic banners on long poles from both walls, at two heights, in three colours (P7).
  const flag = banner();
  const colours = [mmwMaterials.clothRed, mmwMaterials.clothGold, mmwMaterials.clothBlue];
  const count = 8;
  for (let k = 0; k < count; k += 1) {
    const x = X0 + (LENGTH * (k + 0.5)) / count;
    const y = LEVEL_2_NORTH + (k % 2 === 0 ? 3.6 : 2.4);
    for (const [z, side] of [[Z0, 0], [Z1, 1]] as const) {
      const m = placed(x, y, z, side === 0 ? 0 : Math.PI);
      kit.add(flag.pole, palette.bronze, m);
      kit.add(flag.cloth, colours[(k + side) % 3] ?? mmwMaterials.clothRed, m);
    }
  }
  // Two ring chandeliers hung from the vault's crown.
  const drop = VAULT_CROWN_Y - (LEVEL_1 + 11.5);
  const ring = chandelier(drop);
  const gilt: [BufferGeometry, Matrix4][] = [CX - LENGTH / 4, CX + LENGTH / 4].map((x) => [ring, placed(x, VAULT_CROWN_Y, CZ)]);
  // Glazed cases against the long walls, between the doors.
  const caseXs = [61.0, 70.4, 79.4, 88.4] as const;
  for (const x of caseXs) {
    for (const [z, out] of [[Z0, 1], [Z1, -1]] as const) {
      const z0 = z + out * 0.2;
      const z1 = z + out * 1.2;
      addBox(kit, palette.metalDark, x - 1.4, LEVEL_1, Math.min(z0, z1), x + 1.4, LEVEL_1 + 0.75, Math.max(z0, z1));
      addBox(kit, palette.glass, x - 1.35, LEVEL_1 + 0.75, Math.min(z0, z1) + 0.05, x + 1.35, LEVEL_1 + 2.5, Math.max(z0, z1) - 0.05);
    }
  }
  // The organ case on the north balcony, its back to the end wall.
  const organ = organCase();
  const m = placed(X1 + 0.3, LEVEL_2_NORTH, CZ, -Math.PI / 2);
  kit.add(organ.case, palette.wood, m);
  gilt.push([organ.pipes, m]);
  kit.add(merged('armor-gilt', gilt), mmwMaterials.gilt, new Matrix4());
}

/** The clerestory walls with their windows, the barrel vault and the gabled roof over the court. */
function buildVault(kit: Kit): void {
  const [rx0, , rx1] = ARMOR_ROOF;
  // Stop the long walls against the inner faces of the end walls, leaving each corner of the clerestory solid once.
  const width = rx1 - rx0 - CLERESTORY_T;
  const centre = (rx0 + rx1) / 2;
  const openings = Array.from({ length: WINDOWS }, (_, k) => ({ shape: 'arch' as const, x: windowX(k) - centre, y: WINDOW_SILL - CLERESTORY_FOOT, width: WINDOW_WIDTH, height: WINDOW_HEIGHT }));
  // A half-turn about Y reverses the north wall's horizontal axis. Keep both sets of openings in register with the vault.
  const south = wall({ width, height: EAVES_Y - CLERESTORY_FOOT, thickness: CLERESTORY_T, openings });
  const north = wall({ width, height: EAVES_Y - CLERESTORY_FOOT, thickness: CLERESTORY_T, openings: openings.map((o) => ({ ...o, x: -o.x })) });
  const roof = gableRoof();
  kit.add(merged('armor-clerestory', [
    [south, placed(centre, CLERESTORY_FOOT, Z0)],
    [north, placed(centre, CLERESTORY_FOOT, Z1, Math.PI)],
    [roof.gables],
    ...[rx0, rx1].map((x) =>
      [UNIT_BOX, boxMatrix(x - CLERESTORY_T / 2, CLERESTORY_FOOT, Z0 - CLERESTORY_T, x + CLERESTORY_T / 2, EAVES_Y, Z1 + CLERESTORY_T)] as const),
  ]), palette.limestone, new Matrix4());
  // Clerestory glazing, set back in the reveals; seen from the court, its fronts face in.
  const glazing = windowUnit({ width: WINDOW_WIDTH, height: WINDOW_HEIGHT, shape: 'arch', cols: 3, rows: 2, frame: 0.1, bar: 0.05 });
  const glazingMetal = merged('armor-clerestory-metal', [[glazing.frame], [glazing.bars]]);
  for (let k = 0; k < WINDOWS; k += 1) {
    for (const [z, turn] of [[Z0 - 0.4, 0], [Z1 + 0.4, Math.PI]] as const) {
      const m = placed(windowX(k), WINDOW_SILL, z, turn);
      kit.add(glazingMetal, palette.metalDark, m);
      kit.add(glazing.glass, palette.glass, m);
    }
  }
  // The vault: plain and cream-white (P7; Robinson in 1910), pierced by the windows' lunettes.
  const vault = lunetteVault({ span: SPAN, rise: VAULT_RISE, length: LENGTH, windows: Array.from({ length: WINDOWS }, (_, k) => windowX(k) - CX), width: WINDOW_WIDTH, sill: WINDOW_SILL - VAULT_SPRING_Y, jamb: WINDOW_JAMB - VAULT_SPRING_Y });
  // Tympana closing the vault's ends over the end walls.
  const end = tympanum();
  const plaster = merged('armor-vault', [
    [vault],
    [end, placed(-LENGTH / 2, 0, 0, Math.PI / 2)],
    [end, placed(LENGTH / 2, 0, 0, -Math.PI / 2)],
  ]);
  kit.add(plaster, mmwMaterials.vaultCream, placed(CX, VAULT_SPRING_Y, CZ));
  kit.add(roof.roof, palette.roofLead, new Matrix4());
}

let tympanumCache: BufferGeometry | null = null;

/** The half ellipse between the vault's springing line and its intrados, 0.4 m thick, front toward +Z; origin at the springing line's centre. */
function tympanum(): BufferGeometry {
  if (tympanumCache !== null) return tympanumCache;
  const w = SPAN / 2 + 0.02;
  const outline: [number, number][] = [];
  const steps = 24;
  for (let k = 0; k <= steps; k += 1) {
    const a = (Math.PI * k) / steps;
    outline.push([w * Math.cos(a), (VAULT_RISE + 0.02) * Math.sin(a)]);
  }
  const b = new MeshBuilder();
  extrudeOutline(b, outline, 0.4);
  tympanumCache = b.build();
  return tympanumCache;
}

let gableCache: { readonly roof: BufferGeometry; readonly gables: BufferGeometry } | null = null;

/** The court's gabled roof and its two gables, in world coordinates. */
function gableRoof(): { readonly roof: BufferGeometry; readonly gables: BufferGeometry } {
  gableCache ??= gableInto(ARMOR_ROOF[0] - 0.5, ARMOR_ROOF[2] + 0.5, Z0 - CLERESTORY_T - 0.6, Z1 + CLERESTORY_T + 0.6, EAVES_Y, ROOF_PITCH_DEG);
  return gableCache;
}

export const armorCourtSteps: readonly StepDef[] = [
  {
    id: 'armor-court-floor',
    chapter: 'mckim-mead-white-1926',
    year: '1910',
    title: 'Pave the Arms and Armor Court',
    detail: 'The court at the heart of the Morgan wing, opened in March 1910 as the Wing of Decorative Arts: a warm stone floor and a low platform down its axis.',
    build: buildFloor,
  },
  {
    id: 'armor-court-arcades',
    chapter: 'mckim-mead-white-1926',
    year: '1910',
    title: 'Frame the court with columns and doors',
    detail: 'Ionic column pairs in the end openings, framed doors into the side galleries, a string course at the balconies and a cornice under the vault.',
    build: buildArcades,
  },
  {
    id: 'armor-court-parade',
    chapter: 'mckim-mead-white-1926',
    year: '1956',
    title: 'Ride in the equestrian parade',
    detail: 'Arms and armour moved into the court in 1956: mounted armours ride in procession under heraldic banners and ring chandeliers; an organ case fills the north balcony.',
    build: buildParade,
  },
];

export const armorCourtVaultStep: StepDef = {
  id: 'armor-court-vault',
  chapter: 'mckim-mead-white-1926',
  year: '1910',
  title: 'Vault the court under its clerestory',
  detail: 'Ten tall round-headed clerestory windows above the galleries light a cream coffered vault 20 m over the floor, under a gabled metal roof.',
  build: buildVault,
};

/** A gabled roof: two slopes from eaves at `eaves` along z0 and z1 up to a ridge midway, between x0 and x1, with undersides; and the two gable walls under it. */
function gableInto(x0: number, x1: number, z0: number, z1: number, eaves: number, pitchDeg: number): { readonly roof: BufferGeometry; readonly gables: BufferGeometry } {
  const b = new MeshBuilder();
  const zm = (z0 + z1) / 2;
  const ridge = eaves + ((z1 - z0) / 2) * Math.tan((pitchDeg * Math.PI) / 180);
  const t = 0.25;
  const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);
  // Slopes, outside then underside.
  b.polygon([v(x0, eaves, z1), v(x1, eaves, z1), v(x1, ridge, zm), v(x0, ridge, zm)]);
  b.polygon([v(x1, eaves, z0), v(x0, eaves, z0), v(x0, ridge, zm), v(x1, ridge, zm)]);
  b.polygon([v(x0, ridge - t, zm), v(x1, ridge - t, zm), v(x1, eaves - t, z1), v(x0, eaves - t, z1)]);
  b.polygon([v(x1, ridge - t, zm), v(x0, ridge - t, zm), v(x0, eaves - t, z0), v(x1, eaves - t, z0)]);
  // Eave fascias and the slopes' raking edges at the ends.
  b.polygon([v(x0, eaves - t, z1), v(x1, eaves - t, z1), v(x1, eaves, z1), v(x0, eaves, z1)]);
  b.polygon([v(x1, eaves - t, z0), v(x0, eaves - t, z0), v(x0, eaves, z0), v(x1, eaves, z0)]);
  for (const [x, side] of [[x1, 1], [x0, -1]] as const) {
    const rake = [v(x, eaves - t, z1), v(x, eaves, z1), v(x, ridge, zm), v(x, ridge - t, zm)];
    b.polygon(side > 0 ? rake.reverse() : rake);
    const back = [v(x, eaves - t, z0), v(x, ridge - t, zm), v(x, ridge, zm), v(x, eaves, z0)];
    b.polygon(side > 0 ? back.reverse() : back);
  }
  // Gables: triangular walls on the clerestory's end walls, from the eaves to under the ridge.
  const g = new MeshBuilder();
  const inset = 0.5 + CLERESTORY_T / 2;
  for (const xc of [x0 + inset, x1 - inset]) {
    const outline: [number, number][] = [
      [z0 + 0.6, eaves - 0.01],
      [zm, ridge - t - 0.02],
      [z1 - 0.6, eaves - 0.01],
    ];
    const mark = g.vertexCount;
    extrudeOutline(g, outline.map(([z, y]) => [z, y] as const), CLERESTORY_T);
    g.transform(mark, new Matrix4().makeBasis(new Vector3(0, 0, 1), new Vector3(0, 1, 0), new Vector3(1, 0, 0)).setPosition(xc, 0, 0));
  }
  return { roof: b.build(), gables: g.build() };
}
