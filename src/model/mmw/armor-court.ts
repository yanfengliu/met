/**
 * The Arms and Armor Court (gallery 371), the central hall of the Morgan wing (Wing F), opened in March 1910 as the Wing of Decorative Arts; arms and armour
 * moved in in 1956; the architecture was restored in 1991 (interior.md, The Arms and Armor Court; Heckscher p. 48).
 * Plan (map, world frame): X 57.15..92.6 by Z −86.0..−72.8, open from the main floor to its vault, which runs on over the second-floor galleries'
 * balconies at both ends; doors in the long walls (map gaps at X 65.9, 74.9, 83.8); an 8 m opening at each end with a pair of columns (X 57.17 and
 * 92.59, Z −80.85 and −77.97); an organ on the north balcony.
 * Its measures are ./armor-dims.ts's, its parts: ./armor-shell.ts the walls, the cornice and the vault's crown, ./armor-vault.ts the vault's bays,
 * ./armor-balcony.ts the limestone, ./armor-roof.ts the clerestory and the roof.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { armourDetail, armourFarGeometry, armourFarMaterial, armourProxyMaterial, armourProxyMatrix } from '../collection/armour/far.js';
import { FIT_OUT, artworkKit } from '../collection/fit-out.js';
import { unitBox } from '../collection/kinds.js';
import { artworkTag } from '../collection/place.js';
import { vitrineGlass } from '../collection/vitrine.js';
import { ORGAN } from '../galleries/display.js';
import { sheet } from '../lib/index.js';
import { palette } from '../palette.js';
import { balcony, COLUMN_TOP, COLUMNS, doorCases } from './armor-balcony.js';
import { AXIS_Z, BALCONY_FLOOR, BAYS, DOOR_HALF, DOOR_TOP, DOORS_X, FLOOR, UPPER_HALF, WALL_HALF } from './armor-dims.js';
import { bannerCloths, heraldry, POLES } from './armor-banners.js';
import { CANNON, cannon } from './armor-cannon.js';
import { ACROSS, caseWork, freeContents, GLASS, pedestalWood, wallContents } from './armor-cases.js';
import { ironwork, lampGlasses } from './armor-ironwork.js';
import { drawn, drawnOnce, drawnSolid, Pen, tone } from './armor-mesh.js';
import { organ, ORGAN_AT } from './armor-organ.js';
import { armour, FREYBERGS, LOCHNERS } from './armor-parts.js';
import { courtFloor, courtStone } from './armor-relief.js';
import { RIDER_Y, stageBand, stageDeck } from './armor-stage.js';
import { clerestory } from './armor-roof.js';
import { courtWalls, crown, endDentils, SIDE_DOOR_TOP, SIDE_DOORS } from './armor-shell.js';
import { vaultBay } from './armor-vault.js';
import { courtColumn } from './court-columns.js';
import { LEVEL_1 } from './dims.js';
import { mmwMaterials } from './materials.js';
import { addBox, placed } from './shapes.js';
import { ARMOR_COURT } from './wings.js';

const [X0, Z0, X1, Z1] = ARMOR_COURT;
const CZ = AXIS_Z;

/**
 * The parade's armours for man and horse on the platform, facing south toward the court's entrance from the Great Hall side (P7), in two ranks of
 * two as the court's photographs of 2025 show them (interior-images.md #P7 and #105): each one's place on the court's axis and its step to the side.
 * The hooves are read on #105, from the balcony, through its solved camera, and brought 0.75 m south with the stage (./armor-stage.ts). In front, on the
 * riders' right, the armour for man and horse 35739 (its man Kunz Lochner's), and on their left the one presumably made for Baron Pankraz von Freyberg
 * (Met object 22874), both built as themselves by the armour kit (../collection/armour/mounted.ts); behind them two horses in their bards, riderless.
 */
const RIDERS = [[72.1, -0.72], [73.75, 0.5], [75.65, -0.55], [77.25, 0.68]] as const;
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

const IDENTITY = new Matrix4();

/** The golden wood of the stage's rail and of the pedestals by the doors. */
const joinery = (): BufferGeometry => drawnSolid('joinery', (pen) => {
  stageBand(pen);
  pedestalWood(pen);
});

function buildFloor(kit: Kit): void {
  // The marble's mean: 0.3 to 0.45 of the walls beside it in #104 and #P7, a dull reddish brown.
  const marble = drawnSolid('floor', (pen) => { pen.use(tone('#8b7972')).box(X0, LEVEL_1, Z0, X1, LEVEL_1 + 0.03, Z1); });
  kit.add(marble, courtFloor, IDENTITY);
  kit.add(joinery(), mmwMaterials.armorBand, IDENTITY);
  kit.add(stageDeck(), mmwMaterials.armorPlatform, IDENTITY);
}

/** The plaster of the walls, the cornice and the end walls, the limestone balconies on their column pairs, and the doors' cases. */
function buildArcades(kit: Kit): void {
  const shaft = courtColumn('armour', 0.7, COLUMN_TOP - LEVEL_1);
  // In P7 the volute faces look down the long axis of the court.
  for (const [x, z] of COLUMNS) kit.add(shaft, palette.limestone, placed(x, LEVEL_1, z, Math.PI / 2));
  kit.add(drawn('shell', (pen) => {
    courtWalls(pen);
    endDentils(pen);
    balcony(pen, true);
    balcony(pen, false);
    doorCases(pen);
  }), courtStone, IDENTITY);
  // The partitions' gaps are open to the ceiling: over each door stands a wall as thick as the partition.
  for (const s of [-1, 1]) {
    const [a, b] = [CZ + s * (WALL_HALF + 0.02), CZ + s * (WALL_HALF + 0.47)];
    const over = (x0: number, x1: number, y0: number, y1: number): void => {
      addBox(kit, palette.plaster, x0, y0, Math.min(a, b), x1, y1, Math.max(a, b));
    };
    for (const x of DOORS_X) over(x - DOOR_HALF, x + DOOR_HALF, DOOR_TOP, BALCONY_FLOOR - 0.45);
    for (const [x0, x1] of SIDE_DOORS) over(x0, x1, SIDE_DOOR_TOP, 14.52);
  }
}

/** The steel, iron and bronze of the room in one mesh: the chandeliers and poles, the riderless horses, the cannon, and the small cases' contents. */
function fittings(): BufferGeometry {
  const pen = new Pen();
  ironwork(pen, POLES);
  cannon(pen);
  freeContents(pen);
  const [near, far] = [RIDERS[2], RIDERS[3]];
  armour(pen, LOCHNERS.horse, placed(near[0], RIDER_Y, CZ + near[1], RIDER_TURN), [0.8, 0.76, 0.7]);
  armour(pen, FREYBERGS.horse, placed(far[0], RIDER_Y, CZ + far[1], RIDER_TURN), [0.62, 0.58, 0.55]);
  return sheet(pen.arms());
}

function buildParade(kit: Kit): void {
  addKitRider(kit, FREYBERG);
  addKitRider(kit, LOCHNER);
  // The walk meets the riderless horses and the cannon as boxes, as it does the riders.
  for (const [x, z] of [RIDERS[2], RIDERS[3]]) kit.add(unitBox(), armourProxyMaterial, new Matrix4().makeScale(2.3, 2.1, 0.86).setPosition(x, RIDER_Y, CZ + z));
  kit.add(unitBox(), armourProxyMaterial, new Matrix4().makeScale(CANNON.breech - CANNON.muzzle, 0.8, 0.66).setPosition((CANNON.breech + CANNON.muzzle) / 2, FLOOR, CANNON.z));
  kit.add(drawnOnce('banners', bannerCloths), heraldry, IDENTITY);
  kit.add(drawnOnce('fittings', fittings), armourFarMaterial, IDENTITY);
  kit.add(drawnOnce('lamps', () => sheet(lampGlasses())), mmwMaterials.lampGlass, IDENTITY);
  kit.add(drawn('cases', caseWork), courtStone, IDENTITY);
  for (const m of GLASS) kit.add(unitBox(), vitrineGlass, m);
  const contents = drawnOnce('contents', () => sheet(wallContents()));
  for (const m of [IDENTITY, ACROSS]) kit.add(contents, armourFarMaterial, m);
  kit.addTagged(drawnOnce('organ', () => {
    const pen = new Pen();
    organ(pen);
    return sheet(pen.arms());
  }), armourFarMaterial, ORGAN_AT, artworkTag(ORGAN));
}

/** The vault: ten bays, the crown between them, and over them the clerestory, its windows and the roof. */
function buildVault(kit: Kit): void {
  const bay = sheet(vaultBay());
  for (const x of BAYS) {
    kit.add(bay, courtStone, placed(x, 0, CZ - UPPER_HALF));
    kit.add(bay, courtStone, placed(x, 0, CZ + UPPER_HALF, Math.PI));
  }
  kit.add(drawn('crown', (pen) => { crown(pen, [65.9, 74.9, 83.8]); }), courtStone, IDENTITY);
  clerestory(kit);
}

export const armorCourtSteps: readonly StepDef[] = [
  {
    id: 'armor-court-floor',
    chapter: 'mckim-mead-white-1926',
    year: '1910',
    title: 'Pave the Arms and Armor Court',
    detail: 'The court at the heart of the Morgan wing, opened in March 1910 as the Wing of Decorative Arts: a floor of rosy marble and a low stage down its axis.',
    build: buildFloor,
  },
  {
    id: 'armor-court-arcades',
    chapter: 'mckim-mead-white-1926',
    year: '1910',
    title: 'Frame the court with columns and doors',
    detail: 'Limestone balconies on Ionic column pairs at both ends, six doors under scrolled consoles, and a plaster cornice of dentils and egg and dart round the walls.',
    build: buildArcades,
  },
  {
    id: 'armor-court-parade',
    chapter: 'mckim-mead-white-1926',
    year: '1956',
    title: 'Ride in the equestrian parade',
    detail: 'Arms and armour moved into the court in 1956: armours for man and horse ride in procession under heraldic banners and ring chandeliers; an organ fills the north balcony.',
    build: buildParade,
  },
];

export const armorCourtVaultStep: StepDef = {
  id: 'armor-court-vault',
  chapter: 'mckim-mead-white-1926',
  year: '1910',
  title: 'Vault the court under its clerestory',
  detail: 'Ten round-headed windows 6.5 m wide light a white vault 20 m over the floor, its groins plaited, its spandrels panelled, under a low gabled metal roof.',
  build: buildVault,
};
