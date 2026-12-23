/**
 * The dressing of the Petrie Court's two stone walls, in one piece with the south wall (./kravis.ts builds the court). Heights over the court's floor and most
 * sizes are the readings in docs/research/interior.md, "The court's east wall and the south wall's trim"; what is marked E is by eye from the photographs
 * interior-images.md #35, #46, #47 and #48. The south wall: round arches with a plain band in banded rustication (./petrie-finishes.ts draws its channels),
 * between two giant pilasters; past them the wide doors' columns under an entablature between square piers; one cornice over all of it, framed panels and
 * windows above, and a deep cornice under the roof. The east wall: a string course, the court's name, and a balcony before three windows.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder, ProfilePen } from '../lib/index.js';
import type { Profile, V3 } from '../lib/index.js';
import { latheInto, sweepInto } from '../lib/sweep.js';
import { Painted } from '../mmw/roman-paint.js';
import type { CourtOpening } from './kravis.js';
import { PETRIE_WORK } from './petrie-finishes.js';
import type { PetrieWork } from './petrie-finishes.js';

export interface CourtWalls {
  /** The south wall's face on the court, and the court's west and east ends. */
  readonly x: number;
  readonly z0: number;
  readonly z1: number;
  /** The old front's face, where the east wall stops. */
  readonly north: number;
  readonly floor: number;
  readonly height: number;
  readonly openings: readonly CourtOpening[];
  readonly wall: BufferGeometry;
  readonly place: Matrix4;
}

/** The wall's stone by eye beside the marbles in #33 and #47, the panels' darker plaster, the windows' painted wood and glass. */
const TONE = { stone: '#c9c0b0', trim: '#cec5b5', panel: '#a99a84', glass: '#4b4a45', recess: '#2a2622' } as const;

/** E: the giant pilasters stand a square pier's width west of the seventh door and east of the first. */
const GIANT = { wide: 1.3, out: 0.32, pier: 0.75, base: 0.45, cap: 0.7 } as const;
const HEAD = 5.4;
const CORNICE = { foot: 7.6, top: 8.24 } as const;
const CROWN = 13.0;
const BAND = { wide: 0.28, out: 0.045 } as const;
/** The coping's underside (kravis.ts), which the crowning cornice carries. */
const CROWN_HIGH = 0.89;

const cornice = new ProfilePen(0, 0).to(0.05, 0).to(0.05, 0.12).quarter(0.09, 0.1, true, 3).to(0.23, 0.24).to(0.23, 0.38).to(0.25, 0.38).quarter(0.06, 0.12, false, 3).to(0.31, 0.56).to(0, CORNICE.top - CORNICE.foot).close();
const crown = new ProfilePen(0, 0).to(0.05, 0).to(0.05, 0.2).to(0.1, 0.24).to(0.1, 0.34).quarter(0.12, 0.13, true, 3).to(0.42, 0.49).to(0.42, 0.66).to(0.45, 0.66).quarter(0.12, 0.15, false, 3).to(0.57, CROWN_HIGH).to(0, CROWN_HIGH).close();
const course = new ProfilePen(0, 0).to(0.05, 0).to(0.05, 0.06).to(0.08, 0.06).to(0.08, 0.12).to(0.05, 0.12).to(0.05, 0.45).to(0.09, 0.45).to(0.09, 0.52).to(0.13, 0.52).to(0.13, 0.6).to(0, 0.62).close();
const architrave = new ProfilePen(0, 0).to(0.05, 0).to(0.05, 0.24).to(0.075, 0.24).to(0.075, 0.52).to(0.12, 0.56).to(0.12, 0.64).to(0, 0.66).close();
const foot = new ProfilePen(0, 0).to(0.1, 0).to(0.1, 0.2).to(0.07, 0.25).to(0.07, 0.3).to(0.045, 0.33).to(0, 0.33).close();
const cap = new ProfilePen(0, 0).to(0.045, 0).to(0.07, 0.02).to(0.07, 0.05).to(0.045, 0.07).to(0.045, 0.2).quarter(0.05, 0.07, true, 3).to(0.125, 0.29).to(0.125, 0.4).to(0, 0.4).close();
/** A moulded frame, out from the opening and out of the wall. */
const frame = new ProfilePen(0, 0).to(0.17, 0).to(0.17, 0.07).to(0.12, 0.07).to(0.1, 0.035).to(0, 0.035).close();
/** As many chords as the wall's own arches have (../lib/wall.ts, detail 'high'): with others the wall's face shows past the band in slivers. */
const ARCH_STEPS = 20;
const band: Profile = { points: [[0, 0], [BAND.wide, 0], [BAND.wide, BAND.out], [0, BAND.out]], closed: true };

/** A wall's face: `at(a, y, o)` is the place `a` along it, `y` over the floor and `o` out into the court; along runs against the reader's right. */
interface Face {
  readonly at: (a: number, y: number, o: number) => V3;
  readonly out: V3;
  /** The side of a box that lies on the wall. */
  readonly back: string;
}

function box(into: Painted<PetrieWork>, face: Face, colour: string, work: PetrieWork, a0: number, a1: number, y0: number, y1: number, o1: number, o0 = 0): void {
  const [p, q] = [face.at(a0, y0, o0), face.at(a1, y1, o1)];
  into.box(colour, work, p[0], p[1], p[2], q[0], q[1], q[2], o0 === 0 ? [face.back] : []);
}

/** A moulding along a wall, from the greater `a` to the lesser, its foot `y` over the floor; `o` how far out its back lies. */
function moulding(into: Painted<PetrieWork>, face: Face, profile: Profile, a0: number, a1: number, y: number, o = 0): void {
  sweepInto(into.b, profile, [face.at(Math.max(a0, a1), y, o), face.at(Math.min(a0, a1), y, o)]);
  into.as(TONE.trim, 'plain');
}

/** A moulded frame round a square opening or a panel. */
function framed(into: Painted<PetrieWork>, face: Face, a0: number, a1: number, y0: number, y1: number): void {
  sweepInto(into.b, frame, [face.at(a1, y0, 0), face.at(a0, y0, 0), face.at(a0, y1, 0), face.at(a1, y1, 0)], { up: face.out, closed: true });
  into.as(TONE.trim, 'plain');
}

/** The plain band round an arch and down its jambs. */
function archBand(into: Painted<PetrieWork>, face: Face, { z0, z1, spring }: CourtOpening): void {
  const [mid, r, steps] = [(z0 + z1) / 2, (z1 - z0) / 2, ARCH_STEPS];
  const arc = Array.from({ length: steps + 1 }, (_, i) => face.at(mid - r * Math.cos((Math.PI * i) / steps), spring + r * Math.sin((Math.PI * i) / steps), 0));
  sweepInto(into.b, band, [face.at(z0, 0, 0), ...arc, face.at(z1, 0, 0)], { up: face.out });
  into.as(TONE.trim, 'plain');
}

/** A pier's face: a strip of the wall a little proud, on a base and under a capital. */
function pier(into: Painted<PetrieWork>, face: Face, a0: number, a1: number): void {
  box(into, face, TONE.stone, 'plain', a0, a1, 0.33, HEAD - 0.4, 0.045);
  moulding(into, face, foot, a0, a1, 0);
  moulding(into, face, cap, a0, a1, HEAD - 0.4);
}

function southWall(into: Painted<PetrieWork>, plan: CourtWalls, face: Face): readonly [number, number] {
  const doors = plan.openings.filter((o) => o.sill === 0);
  const arches = doors.filter((o) => o.crown > o.spring);
  const wide = doors.filter((o) => o.crown === o.spring);
  const lastWest = wide.filter((o) => o.z1 < (arches[0]?.z0 ?? 0)).at(-1);
  const firstEast = wide.find((o) => o.z0 > (arches.at(-1)?.z1 ?? 0));
  if (lastWest === undefined || firstEast === undefined) throw new Error('petrieWalls: the arches stand between two groups of wide doors.');
  const giants = [lastWest.z1 + GIANT.pier + GIANT.wide / 2, firstEast.z0 - GIANT.pier - GIANT.wide / 2] as const;
  const half = GIANT.wide / 2;
  // Along the arches: the bands, a plinth from door to door, the cornice.
  for (const arch of arches) archBand(into, face, arch);
  const stops = [giants[0] + half, ...arches.flatMap((o) => [o.z0 - BAND.wide, o.z1 + BAND.wide]), giants[1] - half];
  for (let i = 0; i + 1 < stops.length; i += 2) box(into, face, TONE.trim, 'plain', stops[i] ?? 0, stops[i + 1] ?? 0, 0, 0.34, 0.06);
  moulding(into, face, cornice, giants[0] + half, giants[1] - half, CORNICE.foot);
  // The ends: square piers beside the wide doors, an architrave from pilaster to end wall, the same cornice.
  for (const [a, b, group] of [[plan.z0, giants[0] - half, wide.slice(0, 2)], [giants[1] + half, plan.z1, wide.slice(2)]] as const) {
    let from = a;
    for (const door of [...group, null]) {
      const to = door?.z0 ?? b;
      const whole = to - from < 2;
      if (whole) pier(into, face, from, to);
      else {
        if (from > a) pier(into, face, from, from + 0.9);
        if (door !== null) pier(into, face, to - 0.9, to);
      }
      from = door?.z1 ?? b;
    }
    moulding(into, face, architrave, a, b, HEAD);
    moulding(into, face, cornice, a, b, CORNICE.foot);
    for (const door of group) {
      const mid = (door.z0 + door.z1) / 2;
      framed(into, face, mid - 1.75, mid + 1.75, 9.25, 12.1);
      box(into, face, TONE.panel, 'plain', mid - 1.75, mid + 1.75, 9.25, 12.1, 0.008);
    }
  }
  for (const g of giants) {
    box(into, face, TONE.stone, 'plain', g - half, g + half, GIANT.base, CROWN - GIANT.cap, GIANT.out);
    box(into, face, TONE.trim, 'plain', g - half - 0.07, g + half + 0.07, 0, GIANT.base - 0.12, GIANT.out + 0.07);
    box(into, face, TONE.trim, 'plain', g - half - 0.035, g + half + 0.035, GIANT.base - 0.12, GIANT.base, GIANT.out + 0.035);
    box(into, face, TONE.trim, 'plain', g - half - 0.03, g + half + 0.03, CROWN - GIANT.cap, CROWN - GIANT.cap + 0.1, GIANT.out + 0.03);
    box(into, face, TONE.trim, 'plain', g - half, g + half, CROWN - GIANT.cap + 0.1, CROWN - 0.22, GIANT.out);
    box(into, face, TONE.trim, 'plain', g - half - 0.05, g + half + 0.05, CROWN - 0.22, CROWN - 0.1, GIANT.out + 0.05);
    box(into, face, TONE.trim, 'plain', g - half - 0.09, g + half + 0.09, CROWN - 0.1, CROWN, GIANT.out + 0.09);
  }
  // Over the arches: a frame and a sill to each window, a framed panel between each two and at both ends.
  const windows = plan.openings.filter((o) => o.sill > 0);
  for (const [i, w] of windows.entries()) {
    framed(into, face, w.z0, w.z1, w.sill, w.crown);
    box(into, face, TONE.trim, 'plain', w.z0 - 0.26, w.z1 + 0.26, w.sill - 0.3, w.sill - 0.17, 0.12);
    const next = windows[i + 1];
    framed(into, face, w.z1 + 0.75, next === undefined ? giants[1] - half - 0.6 : next.z0 - 0.75, w.sill, w.crown);
    if (i === 0) framed(into, face, giants[0] + half + 0.6, w.z0 - 0.75, w.sill, w.crown);
  }
  return giants;
}

/** The three windows' middles on the court's axis and beside it, and the balcony before them. */
const WINDOWS = { x: -56.22, apart: 1.78, half: 0.5, head: 11.6 } as const;
const BALCONY = { x0: -58.85, x1: -53.5, foot: 8.6, floor: 8.8, rail: 9.45, deep: 1.0 } as const;

function balcony(into: Painted<PetrieWork>, face: Face): void {
  const { x0, x1, foot: y, floor, rail, deep } = BALCONY;
  const slab = (grow: number, y0: number, y1: number): void => { box(into, face, TONE.trim, 'plain', x0 - grow, x1 + grow, y0, y1, deep + grow); };
  slab(-0.06, y, y + 0.1);
  slab(0.02, y + 0.1, floor);
  // The rail and its plinth on the front and both ends, dies under the piers between the windows and at the corners.
  const run = (y0: number, y1: number, t: number): void => {
    box(into, face, TONE.trim, 'plain', x0, x1, y0, y1, deep, deep - t);
    for (const a of [x0, x1 - t]) box(into, face, TONE.trim, 'plain', a, a + t, y0, y1, deep - t);
  };
  run(floor, floor + 0.07, 0.2);
  run(rail - 0.11, rail, 0.22);
  const inner = [WINDOWS.x - WINDOWS.apart / 2, WINDOWS.x + WINDOWS.apart / 2].map((x) => [x - 0.27, x + 0.27] as const);
  const dies = [[x0 + 0.01, x0 + 0.24] as const, ...inner, [x1 - 0.24, x1 - 0.01] as const];
  for (const [a, b] of dies) box(into, face, TONE.trim, 'plain', a, b, floor + 0.07, rail - 0.11, deep - 0.02, deep - 0.18);
  for (const a of [x0 + 0.03, x1 - 0.19]) box(into, face, TONE.trim, 'plain', a, a + 0.16, floor + 0.07, rail - 0.11, deep - 0.18);
  const tall = rail - 0.11 - floor - 0.07;
  const turned = new MeshBuilder();
  latheInto(turned, { points: [[0, 0], [0.052, 0], [0.03, 0.06], [0.056, 0.17], [0.028, tall - 0.06], [0.05, tall], [0, tall]], closed: false }, { segments: 6, profileCreaseDeg: 70 });
  const baluster = turned.build();
  for (let k = 0; k + 1 < dies.length; k += 1) {
    const [a, b] = [dies[k]?.[1] ?? 0, dies[k + 1]?.[0] ?? 0];
    for (let i = 0; i < 8; i += 1) {
      const [px, py, pz] = face.at(a + ((b - a) * (i + 0.5)) / 8, floor + 0.07, deep - 0.1);
      into.add(TONE.trim, 'plain', baluster, new Matrix4().makeTranslation(px, py, pz));
    }
  }
  into.as(TONE.trim, 'plain');
}

function eastWall(into: Painted<PetrieWork>, plan: CourtWalls, face: Face): void {
  // A facing over the older wing's wall (../mmw/party-walls.ts), from the south wall's face to the old front.
  box(into, face, TONE.stone, 'ashlar', plan.x, plan.north, 0, plan.height, SKIN);
  const proud: Face = { ...face, at: (a, y, o) => face.at(a, y, o + SKIN) };
  box(into, proud, TONE.recess, 'plain', plan.x + 0.4, plan.north, 0.1, 0.33, 0.006);
  box(into, proud, TONE.trim, 'plain', plan.x + 0.1, plan.north, 0.36, 0.8, 0.05);
  moulding(into, proud, course, plan.x + 0.1, plan.north, 6.2);
  for (const k of [-1, 0, 1]) {
    const mid = WINDOWS.x + k * WINDOWS.apart;
    const [a, b] = [mid - WINDOWS.half, mid + WINDOWS.half];
    framed(into, proud, a, b, BALCONY.floor, WINDOWS.head);
    box(into, proud, TONE.glass, 'glass', a, b, BALCONY.floor, WINDOWS.head, 0.012);
  }
  balcony(into, proud);
}
const SKIN = 0.05;

/** The court's south wall with its dressing, the east wall's facing, and the cornice that runs round both. */
export function petrieWalls(plan: CourtWalls): BufferGeometry {
  const into = new Painted<PetrieWork>(PETRIE_WORK);
  into.add(TONE.stone, 'ashlar', plan.wall, plan.place);
  const south: Face = { at: (a, y, o) => [plan.x + o, plan.floor + y, a], out: [1, 0, 0], back: '-x' };
  const east: Face = { at: (a, y, o) => [a, plan.floor + y, plan.z1 - o], out: [0, 0, -1], back: '+z' };
  const giants = southWall(into, plan, south);
  eastWall(into, plan, east);
  // The crowning cornice, from the old front round the corner to the park, forward over each giant pilaster.
  const path: V3[] = [east.at(plan.north, CROWN, SKIN), east.at(plan.x, CROWN, SKIN)];
  for (const g of [...giants].reverse()) for (const [a, o] of [[1, 0], [1, 1], [-1, 1], [-1, 0]] as const) path.push(south.at(g + a * (GIANT.wide / 2), CROWN, o * GIANT.out));
  path.push(south.at(plan.z0, CROWN, 0));
  sweepInto(into.b, crown, path);
  into.as(TONE.trim, 'plain');
  return into.build();
}
