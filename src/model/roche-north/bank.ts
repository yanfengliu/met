/**
 * The marble front of the Branch Bank of the United States (Martin E. Thompson, 1822–24, 15½ Wall Street), re-erected in 1924 as the south face of
 * Grosvenor Atterbury's American Wing; since 1980 the north wall of the Charles Engelhard Court (Heckscher pp. 54, 75).
 * Two storeys and seven bays (Heckscher p. 54): a rusticated ground storey with six windows and a central arched door up a flight of steps; an upper storey
 * of seven windows, the central three pedimented between four fluted Ionic pilasters; an entablature with a pediment over the centre (P5, index 18).
 * The floor, threshold and window levels refer to the landing below
 * the main court. See docs/research/court-sculpture.md for the camera fit.
 * Built in three tiers (ground storey, upper storey, entablature and pediment), each merged into one geometry per material, so the front goes up tier by tier.
 * Local frame: origin at the court floor on the facade's centre line, front face at z = 0 facing +Z, x across; placed facing south (world −X).
 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { corniceProfile, corniceRun, doorUnit, pilaster, stairFlight, stringCourseProfile, surround, sweep, wall, windowUnit } from '../lib/index.js';
import type { Kit } from '../../build/types.js';
import { doorTag } from '../doors.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { palette } from '../palette.js';
import { areaMaterials } from './materials.js';
import { BANK_DOOR_Z, BANK_FRONT_X, COURT, FACADE_STEPS, TERRACE_Y } from './plan.js';
import { UNIT_BOX, boxMatrix, merge, prismZ } from './shapes.js';

const WIDTH = COURT.maxZ - COURT.minZ;
const HALF = WIDTH / 2;
const THICK = 1.38;
const GROUND = 5.58;
const UPPER_TOP = 12.9;
const CORNICE_TOP = 14.5;
const APEX = 16.4;
const BAYS: readonly number[] = [-10.4, -7.67, -3.7, 0, 3.7, 7.67, 10.4];
const PILASTERS: readonly number[] = [-5.56, -1.75, 1.75, 5.56];
const DOOR = { width: 1.9, height: 4.24, sill: .15 } as const;
const LOW_WINDOW = { width: 1.45, height: 2.82, sill: 1.23 } as const;
const HIGH_WINDOW = { width: 1.4, height: 2.98, sill: 7.39 } as const;
const PEDIMENT_HALF = 5.75;
/** The court's terrace before the facade stands this high above the court floor (engelhard.ts); the door's flight climbs from it. */
const TERRACE_RISE = TERRACE_Y - MAIN_FLOOR_Y;

/** The facade's frame in the world: its front faces south (world −X) into the court; local x runs along world +Z. */
export const BANK_FRAME = new Matrix4().compose(new Vector3(BANK_FRONT_X, MAIN_FLOOR_Y, (COURT.minZ + COURT.maxZ) / 2), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2), new Vector3(1, 1, 1));

type Part = readonly [BufferGeometry, Matrix4];
const at = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeTranslation(x, y, z);
const slab = (min: readonly [number, number, number], max: readonly [number, number, number]): Part => [UNIT_BOX, boxMatrix(min, max)];
const DOOR_UNIT = (): ReturnType<typeof doorUnit> => doorUnit({ width: DOOR.width, height: DOOR.height, shape: 'arch', leaves: 2, panels: 3 });

/** P5 shows seven spokes across two half rings. The door unit supplies the transom and the pane.
 * The bars stand just in front of the glass, clear of the locked leaves. */
function tracery(): Part[] {
  const spring = DOOR.sill + DOOR.height - DOOR.width / 2;
  const r = DOOR.width / 2 - 0.08;
  const members: Part[] = [];
  for (let i = 1; i < 8; i++) {
    const tr = at(0, spring, -0.38).multiply(new Matrix4().makeRotationZ(Math.PI * i / 8));
    members.push([UNIT_BOX, tr.multiply(boxMatrix([0, -0.014, -0.02], [r, 0.014, 0.02]))]);
  }
  for (const radius of [r * 0.38, r * 0.72]) {
    const half = Array.from({ length: 25 }, (_, i) => {
      const a = Math.PI * i / 24;
      return [radius * Math.cos(a), spring + radius * Math.sin(a), -0.38] as const;
    });
    members.push([sweep({
      closed: true, points: [[-0.014, -0.018], [0.014, -0.018], [0.014, 0.018], [-0.014, 0.018]],
    }, half, { up: [0, 0, 1] }), new Matrix4()]);
  }
  return members;
}

/** The ground storey's windows and the door's frame and fanlight: [metal parts, glass parts]. */
function lowWindows(): readonly (readonly Part[])[] {
  const unit = windowUnit({ width: LOW_WINDOW.width, height: LOW_WINDOW.height, cols: 3, rows: 4 });
  const door = DOOR_UNIT();
  const metal: Part[] = [[door.frame, at(0, DOOR.sill, -0.35)], ...tracery()];
  const glass: Part[] = door.glass === undefined ? [] : [[door.glass, at(0, DOOR.sill, -0.35)]];
  for (const x of BAYS.filter((b) => b !== 0)) {
    metal.push([unit.frame, at(x, LOW_WINDOW.sill, -0.2)], [unit.bars, at(x, LOW_WINDOW.sill, -0.2)]);
    glass.push([unit.glass, at(x, LOW_WINDOW.sill, -0.2)]);
  }
  return [metal, glass];
}

/** The upper storey's seven windows: [metal parts, glass parts]. */
function highWindows(): readonly (readonly Part[])[] {
  const unit = windowUnit({ width: HIGH_WINDOW.width, height: HIGH_WINDOW.height, cols: 3, rows: 4 });
  const metal = BAYS.flatMap((x): Part[] => [
    [unit.frame, at(x, HIGH_WINDOW.sill, -0.2)],
    [unit.bars, at(x, HIGH_WINDOW.sill, -0.2)],
  ]);
  return [metal, BAYS.map((x): Part => [unit.glass, at(x, HIGH_WINDOW.sill, -0.2)])];
}

/** The ground storey: rusticated wall with its openings, the string course over it, and the flight from the terrace up to the door. */
function groundStone(): Part[] {
  const body = wall({
    width: WIDTH,
    height: GROUND,
    thickness: THICK,
    openings: BAYS.map((x) => (x === 0 ? { shape: 'arch' as const, x, y: DOOR.sill, width: DOOR.width, height: DOOR.height } : { x, y: LOW_WINDOW.sill, width: LOW_WINDOW.width, height: LOW_WINDOW.height })),
    rustication: { course: .446, joint: .026, depth: .032, start: .11, stop: GROUND - .45 },
  });
  const course = sweep(stringCourseProfile({ height: 0.42, projection: 0.16 }), [
    [-HALF, GROUND - 0.21, 0],
    [HALF, GROUND - 0.21, 0],
  ]);
  const width = FACADE_STEPS.maxZ - FACADE_STEPS.minZ;
  const run = FACADE_STEPS.maxX - FACADE_STEPS.minX;
  const flight = stairFlight({ width, steps: 5, riser: (DOOR.sill - TERRACE_RISE) / 5, tread: run / 5, nosing: 0.02 });
  const centre = (FACADE_STEPS.minZ + FACADE_STEPS.maxZ) / 2 - BANK_DOOR_Z;
  return [
    [body, new Matrix4()],
    [surround({ ...DOOR, shape: 'arch', head: 'none', sill: false, trim: 0.23, projection: 0.16 }), at(0, DOOR.sill, 0)],
    ...BAYS.filter((x) => x !== 0).map((x): Part => [
      surround({ ...LOW_WINDOW, sill: true, trim: 0.135, projection: 0.085, head: 'none' }), at(x, LOW_WINDOW.sill, 0),
    ]),
    slab([-HALF, TERRACE_RISE, -THICK], [HALF, 0, .08]),
    [course, new Matrix4()],
    [flight.steps, at(centre, TERRACE_RISE, run + (BANK_FRONT_X - FACADE_STEPS.maxX))],
  ];
}

/** The upper storey: its wall, four fluted Ionic pilasters, cornice caps over the outer windows and pediments over the central three. */
function upperStone(): Part[] {
  const body = wall({ width: WIDTH, height: CORNICE_TOP - GROUND, thickness: THICK, openings: BAYS.map((x) => ({ x, y: HIGH_WINDOW.sill - GROUND, width: HIGH_WINDOW.width, height: HIGH_WINDOW.height })) });
  const shaft = pilaster({ order: 'ionic', width: 0.56, height: UPPER_TOP - GROUND - 0.1, projection: 0.14 });
  // Give the reveals, sills and rakes the stepped profiles seen in P5.
  const casings = (x: number): Part => [
    surround({ ...HIGH_WINDOW, sill: true, trim: 0.175, projection: 0.115, head: Math.abs(x) > 4 ? 'cornice' : 'triangular', pitch: 20 }),
    at(x, HIGH_WINDOW.sill, 0),
  ];
  return [
    [body, at(0, GROUND, 0)],
    ...PILASTERS.map((x): Part => [shaft, at(x, GROUND + 0.05, 0)]),
    ...BAYS.map(casings),
  ];
}

/** The crown: architrave and frieze band, the dentilled cornice, the parapets over the outer bays, the tympanum and the raking cornices. */
function crownStone(): Part[] {
  const cornice = corniceRun({
    path: [
      [-HALF, CORNICE_TOP - 0.62, 0.1],
      [HALF, CORNICE_TOP - 0.62, 0.1],
    ],
    height: 0.62,
    projection: 0.55,
    modillions: false,
    dentils: true,
  });
  const rise = APEX - CORNICE_TOP;
  const tympanum = prismZ(
    [
      [-PEDIMENT_HALF, 0],
      [PEDIMENT_HALF, 0],
      [0, rise],
    ],
    -0.6,
    0.05,
  );
  // Turn the cornice profile into the plane of the front (as in lib/surround).
  // A single sweep mitres each moulding at the ridge, as seen in P5.
  const profile = corniceProfile({ height: 0.5, projection: 0.45, modillions: false, dentils: false });
  const rake = sweep(
    { closed: true, points: profile.points.map(([d, h]) => [-h, d] as const) },
    [[-PEDIMENT_HALF, 0, 0], [0, rise, 0], [PEDIMENT_HALF, 0, 0]],
    { up: [0, 0, 1], pathCreaseDeg: 10 },
  );
  const dentil = cornice.dentil;
  return [
    slab([-HALF, UPPER_TOP, -0.02], [HALF, CORNICE_TOP - 0.62, 0.1]),
    [cornice.moulding, new Matrix4()],
    ...(dentil === undefined ? [] : cornice.dentils.map((m): Part => [dentil, m])),
    ...[-1, 1].map((s): Part => slab([Math.min(s * PEDIMENT_HALF, s * HALF), CORNICE_TOP, -0.4], [Math.max(s * PEDIMENT_HALF, s * HALF), CORNICE_TOP + 0.62, 0.05])),
    [tympanum, at(0, CORNICE_TOP, 0)],
    [rake, at(0, CORNICE_TOP - 0.02, 0.05)],
  ];
}

/** The whole facade, tier by tier: each tier's marble, and the windows (frames and bars white, glass dark) with the tier they sit in. */
export function addBankFacade(kit: Kit): void {
  const frame = BANK_FRAME;
  const [lowMetal = [], lowGlass = []] = lowWindows();
  const [highMetal = [], highGlass = []] = highWindows();
  kit.add(merge('rn-bank-ground', groundStone), areaMaterials.bankMarble, frame.clone());
  kit.add(merge('rn-bank-low-metal', () => lowMetal), areaMaterials.whiteSteel, frame.clone());
  kit.add(merge('rn-bank-low-glass', () => lowGlass), palette.glassDark, frame.clone());
  // The bank's door is locked (src/model/doors.ts): its leaves stay shut, and solid.
  kit.addTagged(DOOR_UNIT().leaf, palette.wood, frame.clone().multiply(at(0, DOOR.sill, -0.35)), doorTag('bank'));
  kit.add(merge('rn-bank-upper', upperStone), areaMaterials.bankMarble, frame.clone());
  kit.add(merge('rn-bank-high-metal', () => highMetal), areaMaterials.whiteSteel, frame.clone());
  kit.add(merge('rn-bank-high-glass', () => highGlass), palette.glassDark, frame.clone());
  kit.add(merge('rn-bank-crown', crownStone), areaMaterials.bankMarble, frame.clone());
}
