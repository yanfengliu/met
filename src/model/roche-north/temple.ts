/**
 * The Temple of Dendur as it stands in gallery 131: a ruin put back together (about 15 BC, Aeolian sandstone; re-erected in 1978).
 * Every joint is where the photographs show it, metres from the foot of the wall's south-east arris: `u` north, `y` up, `v` east, so the temple's front lies near
 * v = 0 and its rear at v = −12.5. The south wall and its broken top are read from P4, the front from DT563, the north side from interior-images.md #39; joints hidden there are
 * estimates (dendur.md, The measured ruin). Its cornice is gone but for stumps, the torus under it is broken twice, and the undressed stones at the back
 * run into the granite that stands for the cliff (./dendur-cliff.ts). The columns are in ./dendur-columns.ts, the porch behind them in ./dendur-porch.ts, the relief in
 * ./relief.ts.
 */
import { COLUMN, addColumns } from './dendur-columns.js';
import { addCornice } from './dendur-cornice.js';
import { UNDRESSED_ROWS, crag, lumps, profile, torn, undressed } from './dendur-crag.js';
import { BEDS, DOOR, FRONT, FRONT_BATTER, NORTH, PORCH, SIDE_BATTER, SKIN, SOUTH, TORUS, WALL, halfRound, type Flank } from './dendur-frame.js';
import { bridging, stone, type Edge } from './dendur-outline.js';
import { addPorch } from './dendur-porch.js';
import { FACE, GAP, type Block, type Plane, type Section, type Stones } from './dendur-stones.js';
import { TINT, tint } from './dendur-tints.js';
import { TEMPLE_LENGTH, TEMPLE_PLINTH, TEMPLE_WIDTH } from './plan.js';

const W = TEMPLE_WIDTH;

/** A course of one side: its joints from the back toward the front, and a tint for each stone between them; a capital marks one left undressed. */
interface Row {
  readonly joints: readonly number[];
  readonly tints: string;
}
/** The stone at the corner: laid along the side, `skin` thick on the front, or along the front, running `depth` back along the side. */
interface Corner {
  readonly skin?: number;
  readonly depth?: number;
  readonly tint: string;
  /** Radius of the worn arris, where the roll that ran up it is lost. */
  readonly worn?: number;
  /** A raw hollow along the foot of the course: how far in from the corner it goes, and its top. */
  readonly hollow?: readonly [to: number, top: number];
}

/** The chase cut up the north wall (#39): v from, to, and the head. */
const CHASE = { from: -1.18, to: -0.85, head: 1.6 } as const;

const SOUTH_ROWS: readonly (readonly Row[])[] = [
  [{ joints: [-7.93, -6.35, -4.63, DOOR.from], tints: 'NBt' }, { joints: [DOOR.to, -2.47, -1.41, -0.32], tints: 'ttp' }],
  [{ joints: [-9.13, -7.6, -6.05, -4.15, DOOR.from], tints: 'bttt' }, { joints: [DOOR.to, -2.81, -2.05, -1.01, 0], tints: 'tptp' }],
  [{ joints: [-11.17, -10.07, -8.47, -6.9, -5.4, DOOR.from], tints: 'Bbttt' }, { joints: [DOOR.to, -1.48, -0.9], tints: 'tt' }],
  [{ joints: [-12.5, -10.9, -9.8, -8.1, -6.4, -4.9, DOOR.from], tints: 'UBtttt' }, { joints: [DOOR.to, -1.79, 0], tints: 'tt' }],
  [{ joints: [-12.62, -9.97, -8.3, -6.8, -5.29, -4.15, -2.42, -1.42, -0.57], tints: 'Ubttbbtt' }],
  [{ joints: [-12.75, -11.2, -9.7, -7.35, -6.07, -4.57, -3.07, -1.68, 0], tints: 'UUbbbbmm' }],
  [{ joints: [-12.6, -11.2, -9.21, -7.9, -6.53, -5.1, -3.6, -2.18, -0.62], tints: 'Ubbbbmmm' }],
  [{ joints: [-12.6, -11.55, -9.83, -8.1, -6.2, -4.6], tints: 'UUmmb' }, { joints: [-3.28, -2.79], tints: 'r' }],
];
const SOUTH_CORNERS: readonly Corner[] = [
  { depth: 0.32, tint: 'p', worn: 0.02 },
  { skin: 0.405, tint: 'p', worn: 0.022 },
  { depth: 0.9, tint: 'p', worn: 0.018 },
  { skin: 0.46, tint: 't', worn: 0.022 },
  { depth: 0.57, tint: 't', worn: 0.016 },
  { skin: 0.6, tint: 't', worn: 0.026, hollow: [0.93, 2.615] },
  { depth: 0.62, tint: 'g', worn: 0.018 },
  { depth: 0.8, tint: 'r', worn: 0.024 },
];
// Joints behind the chase are read from #39 where it shows them, else estimated on the south wall's lengths. It shows this side pale as far back as it goes, its undressed
// stones too, but for the two courses under the architrave: they are red to 3 m behind the front, and in part to 9 m.
const NORTH_ROWS: readonly (readonly Row[])[] = [
  [{ joints: [-6.92, -4.9, -3.1, CHASE.from], tints: 'Ttp' }, { joints: [CHASE.to, 0], tints: 'p' }],
  [{ joints: [-8.6, -6.4, -4.75, -3.6, -2.2, CHASE.from], tints: 'Ttptp' }, { joints: [CHASE.to, -0.62], tints: 't' }],
  [{ joints: [-10.58, -8.8, -7.0, -5.3, -3.9, -2.45, CHASE.from], tints: 'TTtptp' }, { joints: [CHASE.to, 0], tints: 'p' }],
  [{ joints: [-12.5, -10.9, -9.2, -7.7, -6.1, -4.5, -2.9, CHASE.from], tints: 'TTttptp' }, { joints: [CHASE.to, -0.7], tints: 't' }],
  [{ joints: [-12.6, -10.9, -9.4, -7.6, -5.9, -4.4, -2.7, -1.45, 0], tints: 'TTttttpt' }],
  [{ joints: [-12.7, -11.3, -9.8, -8.2, -6.6, -5.2, -3.7, -2.25, -0.75], tints: 'TTtttttt' }],
  [{ joints: [-12.6, -10.9, -9.0, -7.6, -5.6, -4.1, -2.95, -1.65, -0.55], tints: 'TTttbtbb' }],
  [{ joints: [-12.6, -11.0, -9.3, -7.8, -6.0, -5.1], tints: 'TTmbb' }, { joints: [-4.6, -3.15, -2.25, -0.86], tints: 'bmb' }],
];
const NORTH_CORNERS: readonly Corner[] = [
  { skin: 0.533, tint: 'p', worn: 0.022 },
  { depth: 0.62, tint: 'p', worn: 0.024 },
  { skin: 0.427, tint: 'p', worn: 0.02 },
  { depth: 0.7, tint: 'p', worn: 0.024 },
  { skin: 0.547, tint: 't', worn: 0.022 },
  { depth: 0.75, tint: 't', worn: 0.026, hollow: [0.87, 2.66] },
  { depth: 0.55, tint: 'r', worn: 0.018 },
  { depth: 0.86, tint: 'r', worn: 0.018 },
];

const bed = (k: number): number => BEDS[k] ?? 0;
/** The front's lean on the right end of a stone that shows there; behind the front's own stones, the same lean about `middle`, where the joint is measured. */
const atFront = (y: number): readonly [number, number] => [0, -FRONT_BATTER * y];
const behindFront = (middle: number) => (y: number): readonly [number, number] => [0, -FRONT_BATTER * (y - middle)];
/** A number from 0 to 1 that shifts a stone's grain from its neighbour's. */
const seededGrain = (v: number): number => { const s = Math.sin(v * 41.3 + 2.1) * 9341.7; return s - Math.floor(s); };
/** How far in from the front the raw hollows of the antae reach: a slab this thick stands for the stone round them. */
const HOLLOW = 0.17;

function layFlank(b: Stones, f: Flank, rows: readonly (readonly Row[])[], corners: readonly Corner[]): void {
  corners.forEach((corner, k) => {
    const [y0, y1] = [bed(k), bed(k + 1)];
    const middle = (y0 + y1) / 2;
    const back = corner.depth === undefined ? Number.NaN : -corner.depth;
    const reachBack = f.deep[k] ?? 0;
    let inner = 0;
    const [tone, grain] = [tint(corner.tint, k * 2.3 + f.anta * 7), k * 0.117 + f.anta];
    for (const { joints, tints } of rows[k] ?? []) {
      joints.slice(0, -1).forEach((from, i) => {
        const to = joints[i + 1] ?? from;
        const key = tints[i] ?? 't';
        const raw = key !== key.toLowerCase();
        const opening = (v: number): boolean => v === DOOR.from || v === DOOR.to || v === CHASE.from || v === CHASE.to;
        const cut = to === 0 && corner.hollow !== undefined;
        const edges: Edge[] = ['joint', cut || to === -0.9 ? 'seam' : to === 0 || opening(to) ? 'free' : 'joint', 'joint', (i === 0 && from < -7) || opening(from) ? 'free' : 'joint'];
        const single = to <= -4.9;
        if (!single) inner = Math.min(inner, from);
        if (raw) {
          crag(b, f.wall, from, to, {
            foot: () => y0 + GAP, head: () => y1 - GAP, rise: undressed(from, to, y0, y1, 0.075, Math.round(from * 31 + k * 7 + f.anta * 100)), along: Math.max(5, Math.round((to - from) / 0.2)), up: UNDRESSED_ROWS,
            depth: single ? WALL - SIDE_BATTER * y1 : SKIN, wear: 0.03, tint: tint(key.toLowerCase(), from * 3.1 + k), face: FACE.picked, grain: seededGrain(from + k), joints: [true, !opening(to), true, !(i === 0 && from < -7)],
          });
          return;
        }
        const look: Block = {
          depth: to === 0 ? (corner.skin ?? SKIN) - SIDE_BATTER * middle : single ? WALL - SIDE_BATTER * y1 : SKIN,
          tint: cut ? tone : tint(key, from * 3.1 + k), ...(cut ? { grain } : {}), edges, hidden: true, wear: 0.012,
        };
        b.block(f.wall, stone(from, cut ? -HOLLOW : to, y0, y1, to === 0 ? atFront : to === back ? behindFront(middle) : undefined), look);
      });
    }
    // The front of the anta: the stone at the corner, and the rest of the course to the anta's inner edge.
    const s = corner.skin ?? SKIN + SIDE_BATTER * y1;
    const battered = (y: number): readonly [number, number] => [SIDE_BATTER * y, 0];
    const joint = corner.skin === undefined ? 'seam' : 'joint';
    const lean = (y: number): readonly [number, number] => [corner.skin === undefined ? 0 : SIDE_BATTER * (y - middle), 0];
    const second = joint === 'seam' ? tone : tint(corner.tint, k * 5.1);
    const seat = { depth: corner.depth === undefined ? HOLLOW : corner.depth - FRONT_BATTER * middle, wear: corner.worn ?? 0.018 };
    if (corner.hollow) {
      // The course is raw along its foot: its carved strip stands over torn stone set back by a hand.
      const [reach, top] = corner.hollow;
      const deep = reachBack - FRONT_BATTER * middle;
      b.block(f.front, stone(0, s, top, y1, battered), { ...seat, tint: tone, grain, edges: ['torn', joint, 'joint', 'free'] });
      b.block(f.front, stone(s, reach, top, y1, lean), { depth: deep, tint: second, grain, edges: ['torn', 'seam', 'joint', joint] });
      // The torn stone bulges toward its foot, where its face still stands near the wall's, and runs back under the strip.
      const raw = torn(0, 0.06, k * 3 + Math.round(f.anta * 1000));
      const hollow = (a: number, y: number): number => raw(a, y) - 0.035 - 0.085 * ((y - y0) / (top - y0)) ** 2 - 0.05 * Math.max(0, (a - reach + 0.2) / 0.2);
      const shared = { foot: () => y0 + GAP, head: () => top + 0.004, rise: hollow, up: 5, wear: 0.012, face: FACE.picked, tint: tint('g', k + f.anta), grain } as const;
      crag(b, f.front, 0, s, { ...shared, along: 9, depth: seat.depth, joints: [true, true, false, false], lean: battered });
      crag(b, f.front, s + 0.001, reach, { ...shared, along: 8, depth: deep, joints: [true, false, false, true], lean });
      b.block(f.front, stone(reach, f.anta, y0, y1), { depth: deep, tint: second, grain, edges: ['joint', 'free', 'joint', 'torn'], wear: 0.012 });
    } else {
      if (corner.depth !== undefined) b.block(f.front, stone(0, s, y0, y1, battered), { ...seat, tint: tone, grain, edges: ['joint', 'seam', 'joint', 'free'] });
      b.block(f.front, stone(s, f.anta, y0, y1, lean), { depth: reachBack - FRONT_BATTER * middle, tint: second, ...(joint === 'seam' ? { grain } : {}), edges: ['joint', 'free', 'joint', joint], wear: 0.012 });
    }
    // The wall's inner skin along the porch. Every fourth course runs on behind the porch's back wall, whose ends reach into it; the others stop just short of that wall's
    // face, and joints over one another stand a little apart, so that no line up the wall lies in two stones for as long as a visitor is tall (src/model/closure.test.ts).
    const bonded = k % 4 === 0;
    const far = bonded ? Math.max(Math.min(inner, PORCH - 0.3), PORCH - 0.7) : PORCH + 0.002;
    const apart = 0.0015 * k;
    const skin = WALL - SKIN - SIDE_BATTER * y1 - 0.002;
    const doorway = f === SOUTH && y0 < DOOR.head - 0.1;
    const cuts = k % 2 === 0 ? [doorway ? DOOR.inner : far, -2.07 + apart, -reachBack] : doorway ? [DOOR.inner, -reachBack] : [far, -2.9 + apart, -1.6 + apart, -reachBack];
    cuts.slice(0, -1).forEach((from, i) => {
      const to = cuts[i + 1] ?? from;
      b.block(f.inner, stone(from, to, y0, y1, to === -reachBack ? behindFront(middle) : undefined), { depth: skin, tint: tint(k > 5 ? 'b' : 't', from + k), edges: ['joint', 'joint', 'joint', i > 0 || (bonded && !doorway) ? 'joint' : doorway ? 'free' : 'seam'], hidden: true, simple: true });
    });
  });
}

/** Where the skin has split off the south wall's eighth course (P4): ochre faces set back under a strip that kept its carving, and a plain fill. */
function spalls(b: Stones): void {
  const [y0, y1] = [bed(7), bed(8)];
  const raw = { depth: SKIN, face: FACE.broken, wear: 0.012, up: 4, joints: [true, true, false, true], foot: () => y0 + GAP } as const;
  const kept = { depth: SKIN, hidden: true, tint: tint('b', 8), grain: 0.31 } as const;
  const wall = SOUTH.wall;
  b.block(wall, stone(-4.6, -4.07, y0, y1), { ...kept, edges: ['joint', 'torn', 'joint', 'joint'] });
  b.block(wall, stone(-4.07, -3.28, 3.74, y1), { ...kept, edges: ['torn', 'joint', 'joint', 'seam'] });
  crag(b, wall, -4.069, -3.281, { ...raw, head: () => 3.744, rise: torn(-0.062, 0.022, 5), along: 6, tint: TINT.o });
  b.block(wall, [[-2.79, 3.73], [-1.42, 3.74], [-1.2, y1], [-2.79, y1]], { ...kept, tint: tint('m', 3), edges: ['torn', 'joint', 'joint', 'joint'] });
  crag(b, wall, -2.789, -1.051, { ...raw, head: profile([[-2.79, 3.734], [-1.42, 3.744], [-1.05, 3.555]]), rise: torn(-0.062, 0.026, 6), along: 12, tint: tint('o', 5) });
  b.block(wall, stone(-1.05, -0.8, y0, 3.55), { depth: SKIN, hidden: true, tint: TINT.f, face: FACE.fill, out: -0.012 });
  b.block(wall, [[-1.05, 3.55], [-0.8, 3.55], [-0.8, y1], [-1.2, y1], [-1.42, 3.74]], { depth: SKIN, hidden: true, tint: tint('b', 6), out: -0.015, edges: ['joint', 'joint', 'joint', 'joint', 'torn'] });
}

/** The chase cut up the north wall's foot, 0.3 m deep, and the stone left over its head. */
function chase(b: Stones): void {
  const wall = NORTH.wall;
  const { from, to, head } = CHASE;
  [0, 1, 2].forEach((k) => {
    // The middle one ends a hair short of its neighbours, as the porch's skin does.
    const short = k === 1 ? 0.0012 : 0;
    b.block(wall, stone(from + short, to - short, bed(k), bed(k + 1)), { depth: SKIN, out: -0.28, hidden: true, tint: tint('t', k), face: FACE.picked });
  });
  b.block(wall, stone(from, to, bed(3), head), { depth: SKIN, out: -0.28, hidden: true, tint: tint('t', 4), face: FACE.picked });
  b.block(wall, stone(from, to, head, bed(4)), { depth: SKIN, hidden: true, tint: tint('t', 5), edges: ['torn', 'seam', 'joint', 'seam'] });
}

/** Where the undressed stones end over the granite at the back, and the wall across it. */
function rear(b: Stones): void {
  const plane: Plane = { mirror: true, place: (u, y, d) => [u, y, -TEMPLE_LENGTH + SIDE_BATTER * y + d] };
  for (let k = 4; k < 8; k++) {
    const cuts = k % 2 === 0 ? [WALL + 0.02, 2.5, 4.1, W - WALL - 0.02] : [WALL + 0.02, 1.9, 3.4, 4.8, W - WALL - 0.02];
    cuts.slice(0, -1).forEach((from, i) => {
      const to = cuts[i + 1] ?? from;
      crag(b, plane, from, to, {
        foot: () => bed(k) + GAP, head: () => bed(k + 1) - GAP, rise: undressed(from, to, bed(k), bed(k + 1), 0.07, Math.round(from * 17 + k * 5)), along: 6, up: 3, depth: 0.6, wear: 0.03,
        tint: tint('u', from + k), face: FACE.picked, grain: seededGrain(from + k), joints: [true, true, true, true],
      });
    });
  }
}

/** The architrave round the temple with the torus on its head: whole on the front, broken off 10.4 m back on the south and 4.6 m back on the north. */
function architrave(b: Stones): void {
  const [y0, y1] = [bed(8), TORUS.y1];
  const middle = (y0 + y1) / 2;
  const front = [0, 2.19, 4.24, 5.67, W];
  // It rests on the antae and on the two columns' abaci.
  const abacus = 0.2825;
  const gaps = [[SOUTH.anta, COLUMN.south - abacus], [COLUMN.south + abacus, COLUMN.north - abacus], [COLUMN.north + abacus, W - NORTH.anta]] as const;
  front.slice(0, -1).forEach((from, i) => {
    const to = front[i + 1] ?? from;
    // The third stone starts a hair past its joint, which stands over the north jamb and the shaft behind it (./dendur-columns.ts, jamb).
    const { outline, edges } = bridging(i === 2 ? from + 0.0012 : from, to, y0, y1, gaps, [to === W ? 'free' : 'joint', 'free', from === 0 ? 'free' : 'joint'], (y) => [from === 0 ? SIDE_BATTER * y : 0, to === W ? -SIDE_BATTER * y : 0]);
    b.block(FRONT, outline, { depth: 0.72 - FRONT_BATTER * middle, tint: tint('m', i + 2), edges, wear: 0.012 });
  });
  const south = [-9.41, -7.22, -6.91, -5.02, -4.235, -3.5, -2.16, -0.72];
  const broken = (from: number, to: number, plane: Plane, key: string, torn: 'left' | 'right' | 'none'): void => {
    b.block(plane, stone(from, to, y0, y1, to === -0.72 ? behindFront(middle) : undefined), { depth: SKIN, tint: tint(key, from), edges: ['joint', torn === 'right' ? 'torn' : 'joint', 'free', torn === 'left' ? 'torn' : 'joint'], wear: 0.013 });
  };
  broken(-10.42, -9.41, SOUTH.wall, 'b', 'left');
  south.slice(0, -1).forEach((from, i) => {
    const to = south[i + 1] ?? from;
    if (from === -7.22) b.block(SOUTH.wall, [[from, y0], [to, y0], [to, 4.02], [from + 0.12, 4.12]], { depth: SKIN, out: -0.05, tint: TINT.o, face: FACE.broken, rough: 0.05, edges: ['joint', 'joint', 'torn', 'torn'] });
    else broken(from, to, SOUTH.wall, i === 0 ? 'b' : 'm', to === -7.22 ? 'right' : 'none');
  });
  const north = [-4.6, -3.55, -2.1, -0.72];
  north.slice(0, -1).forEach((from, i) => { broken(from, north[i + 1] ?? from, NORTH.wall, i === 0 ? 'b' : 'm', i === 0 ? 'left' : 'none'); });
  // Loose stones on the lower back walls.
  const loose = { foot: () => y0 + GAP, depth: 0.6, face: FACE.broken, wear: 0.05, up: 3, joints: [true, false, false, false] } as const;
  crag(b, SOUTH.wall, -11.85, -10.5, { ...loose, head: profile([[-11.85, 4.0], [-11.7, 4.12], [-11.4, 4.17], [-10.95, 4.19], [-10.7, 4.12], [-10.5, 4.06]]), rise: undressed(-11.85, -10.5, y0, 4.18, 0.09, 11), along: 8, tint: tint('b', 11) });
  crag(b, NORTH.wall, -5.8, -5.1, { ...loose, head: profile([[-5.8, 3.95], [-5.6, 4.02], [-5.35, 4.04], [-5.1, 3.98]]), rise: undressed(-5.8, -5.1, y0, 4.04, 0.07, 12), along: 5, tint: tint('b', 12) });
  b.block(NORTH.wall, stone(-5.1, -4.6, bed(7), 3.65), { depth: SKIN, tint: tint('b', 13), edges: ['joint', 'joint', 'torn', 'joint'] });
  // The torus, a half round in the same stones, bound with ribbons (./relief.ts).
  const roll = halfRound(TORUS.y0, TORUS.y1, TORUS.out);
  const reach = 0.04;
  const torus = (plane: Plane, joints: readonly number[], skip?: number): void => {
    joints.slice(0, -1).forEach((from, i) => {
      if (from === skip) return;
      const to = joints[i + 1] ?? from;
      const sections: Section[] = [{ a: from, shape: roll }, { a: to, shape: roll }];
      b.run(plane, sections, { tint: tint('m', from * 1.3), wear: 0.008, ends: [i === 0 ? 'free' : 'joint', 'joint'] });
    });
  };
  const lean = SIDE_BATTER * TORUS.y1;
  const face = -FRONT_BATTER * TORUS.y1;
  torus(FRONT, [lean - reach, 2.19, 4.24, 5.67, W - lean + reach]);
  torus(SOUTH.wall, [-10.5, -9.41, -7.22, -6.91, -5.02, -4.235, -3.5, -2.16, -0.72, face + reach], -7.22);
  torus(NORTH.wall, [-4.6, -3.55, -2.1, -0.72, face + reach]);
}

/**
 * What is left of the rolls that ran up the front's two outer arrises (DT563): worn lengths as thick as a wrist, broken off at both ends, each in the stone it is cut
 * from. `k` is its course, 8 the architrave's.
 */
function cornerRolls(b: Stones): void {
  const pieces: readonly (readonly [Flank, k: number, y0: number, y1: number])[] = [
    [SOUTH, 8, 3.875, 4.27], [SOUTH, 6, 2.83, 3.265], [SOUTH, 4, 1.95, 2.305], [SOUTH, 3, 1.55, 1.78],
    [NORTH, 8, 3.875, 4.27], [NORTH, 7, 3.28, 3.85], [NORTH, 6, 3.02, 3.26],
  ];
  const n = 10;
  for (const [side, k, y0, y1] of pieces) {
    const worn = lumps(Math.round(y0 * 100 + side.anta * 50));
    const corner = (side === SOUTH ? SOUTH_CORNERS : NORTH_CORNERS)[k];
    const cells = Math.max(3, Math.round((y1 - y0) / 0.1));
    // From its head down: a broken end, the roll, a broken end.
    const steps: readonly (readonly [y: number, size: number, ragged: number])[] = [
      [y1, 0.5, 0.02], [y1 - 0.022, 0.96, 0.028], ...Array.from({ length: cells - 1 }, (_, j) => [y1 - ((y1 - y0) * (j + 1)) / cells, 1, 0] as const), [y0 + 0.022, 0.96, 0.028], [y0, 0.5, 0.02],
    ];
    const rings = steps.map(([y, size, ragged]) => Array.from({ length: n }, (_, i) => {
      const t = (2 * Math.PI * i) / n;
      const [c, s] = [Math.cos(t), Math.sin(t)];
      const r = 0.058 * size * (1 + 0.17 * worn(1.4 * c + 7 * y, 1.4 * s + 3));
      const x = SIDE_BATTER * y + 0.012 + 0.006 * worn(4 * y, 9.5) + r * c;
      return [side === SOUTH ? x : W - x, y + ragged * worn(1.1 * c + 5, 1.1 * s + 9 * y), -FRONT_BATTER * y - 0.012 - r * s] as const;
    }));
    b.loft(rings, [], {
      tint: corner ? tint(corner.tint, k * 2.3 + side.anta * 7) : tint('m', side === SOUTH ? 2 : 5), grain: seededGrain(k + side.anta), face: FACE.picked,
    }, side === NORTH);
  }
}

/** The worn sandstone plinth under the front and the walls' front halves, dressed with a pick. */
function plinth(b: Stones): void {
  const { out, height } = TEMPLE_PLINTH;
  /** Half the way round a corner's rounded arris. */
  const round = 0.045;
  const lay = (plane: Plane, joints: readonly number[], keys: string): void => {
    joints.slice(0, -1).forEach((from, i) => {
      const to = joints[i + 1] ?? from;
      const seed = Math.round(Math.abs(from) * 97 + i * 13 + (plane.mirror === true ? 500 : 0));
      const [worn, broad] = [torn(0, 0.022, seed), lumps(seed + 5)];
      // Its upper arris is rubbed away by a finger's breadth or three. Round a corner it is worn alike and not past the middle of the rounding, or its face would cross itself.
      const rise = (a: number, y: number): number => {
        const turns = Math.abs(a) <= round;
        const at = turns ? 0 : a;
        return Math.max(turns ? -0.025 : -1, worn(at, y) - 0.022 * Math.max(0, 1 + y / 0.035 + 0.7 * broad(at * 4.1, 2.3)));
      };
      const cells = Math.max(3, Math.round((to - from) / 0.14));
      const places = Array.from({ length: cells - 1 }, (_, k) => from + ((to - from) * (k + 1)) / cells);
      // Round a corner, columns close together on the arris.
      const along = from < 0 && to > 0 && plane.mirror === undefined ? [...places.filter((a) => Math.abs(a) > 0.07), -0.045, -0.014, 0.014, 0.045].sort((p, q) => p - q) : places;
      crag(b, plane, from + GAP, to - GAP, { foot: () => -height, head: (a) => -GAP - 0.014 * Math.max(0, broad(a * 3.3, 7.7)), rise, along, up: 3, depth: 0.5, wear: 0.016, face: FACE.picked, tint: tint(keys[i % keys.length] ?? 't', from), grain: seededGrain(from + i), joints: [false, true, false, true] });
    });
  };
  // The plinth's upright face, `a` measured from its corner: south to the south-east corner and on along the front, and along the front to the north-east one and on west.
  const arc = (a: number, d: number): readonly [number, number] => { const t = ((a + round) / (2 * round)) * (Math.PI / 2); return [round - (round - d) * Math.cos(t), round - (round - d) * Math.sin(t)]; };
  const southEast: Plane = { place: (a, y, d) => {
    const [x, z] = a < -round ? [d, -a] : a > round ? [a, d] : arc(a, d);
    return [x - out, y, out - z];
  } };
  const northEast: Plane = { place: (a, y, d) => {
    const [z, x] = a < -round ? [d, -a] : a > round ? [a, d] : arc(a, d);
    return [W + out - x, y, out - z];
  } };
  lay(southEast, [-4.71, -3.88, -3.12, -2.36, -1.52, 0.51, 1.0, 1.55, 2.02, 2.54], 'tbtptptpt');
  lay(northEast, [4.05 - W - out, 4.4 - W - out, 4.9 - W - out, 5.39 - W - out, 1.91, 2.61], 'tptpt');
}

/** All the sandstone of the temple, one geometry in its own frame. */
export function templeStones(b: Stones): void {
  layFlank(b, SOUTH, SOUTH_ROWS, SOUTH_CORNERS);
  layFlank(b, NORTH, NORTH_ROWS, NORTH_CORNERS);
  spalls(b);
  chase(b);
  rear(b);
  addPorch(b);
  architrave(b);
  cornerRolls(b);
  addCornice(b);
  addColumns(b);
  plinth(b);
}
